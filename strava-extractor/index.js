const https = require('https')
const fs = require('fs')
const path = require('path')

/**
 * Strava Activities Extractor
 * Extracts all sport activities from Strava to local environment
 */
class StravaExtractor {
  constructor (config) {
    this.clientId = config.clientId
    this.clientSecret = config.clientSecret
    this.refreshToken = config.refreshToken
    this.accessToken = config.accessToken
    this.outputDir = config.outputDir || './strava-activities'
  }

  /**
   * Makes an HTTPS request
   */
  _makeRequest (options, postData = null) {
    return new Promise((resolve, reject) => {
      const req = https.request(options, (res) => {
        let data = ''
        res.on('data', (chunk) => {
          data += chunk
        })
        res.on('end', () => {
          if (res.statusCode >= 200 && res.statusCode < 300) {
            try {
              resolve(JSON.parse(data))
            } catch (e) {
              resolve(data)
            }
          } else {
            reject(new Error(`HTTP ${res.statusCode}: ${data}`))
          }
        })
      })

      req.on('error', reject)

      if (postData) {
        req.write(postData)
      }

      req.end()
    })
  }

  /**
   * Refreshes the access token using the refresh token
   */
  async refreshAccessToken () {
    console.log('Refreshing access token...')

    const postData = new URLSearchParams({
      client_id: this.clientId,
      client_secret: this.clientSecret,
      grant_type: 'refresh_token',
      refresh_token: this.refreshToken
    }).toString()

    const options = {
      hostname: 'www.strava.com',
      port: 443,
      path: '/oauth/token',
      method: 'POST',
      headers: {
        'Content-Type': 'application/x-www-form-urlencoded',
        'Content-Length': postData.length
      }
    }

    try {
      const response = await this._makeRequest(options, postData)
      this.accessToken = response.access_token
      this.refreshToken = response.refresh_token
      console.log('Access token refreshed successfully')
      return response
    } catch (error) {
      throw new Error(`Failed to refresh access token: ${error.message}`)
    }
  }

  /**
   * Fetches activities from Strava API with pagination
   */
  async fetchActivities (page = 1, perPage = 200, allActivities = []) {
    console.log(`Fetching activities page ${page}...`)

    const options = {
      hostname: 'www.strava.com',
      port: 443,
      path: `/api/v3/athlete/activities?page=${page}&per_page=${perPage}`,
      method: 'GET',
      headers: {
        Authorization: `Bearer ${this.accessToken}`
      }
    }

    try {
      const activities = await this._makeRequest(options)

      if (activities.length === 0) {
        console.log(`No more activities found. Total: ${allActivities.length}`)
        return allActivities
      }

      console.log(`Retrieved ${activities.length} activities on page ${page}`)
      allActivities.push(...activities)

      // Rate limiting: Strava allows 100 requests per 15 minutes
      // Add a small delay between requests
      await new Promise(resolve => setTimeout(resolve, 1000))

      // Recursively fetch next page
      return this.fetchActivities(page + 1, perPage, allActivities)
    } catch (error) {
      if (error.message.includes('401')) {
        console.log('Access token expired, refreshing...')
        await this.refreshAccessToken()
        return this.fetchActivities(page, perPage, allActivities)
      }
      throw error
    }
  }

  /**
   * Saves activities to local JSON files
   */
  async saveActivities (activities) {
    // Create output directory if it doesn't exist
    if (!fs.existsSync(this.outputDir)) {
      fs.mkdirSync(this.outputDir, { recursive: true })
    }

    // Save all activities to a single file
    const allActivitiesPath = path.join(this.outputDir, 'all-activities.json')
    fs.writeFileSync(allActivitiesPath, JSON.stringify(activities, null, 2))
    console.log(`Saved all activities to ${allActivitiesPath}`)

    // Also save individual activity files
    const individualDir = path.join(this.outputDir, 'individual')
    if (!fs.existsSync(individualDir)) {
      fs.mkdirSync(individualDir, { recursive: true })
    }

    activities.forEach(activity => {
      const filename = `${activity.id}-${activity.name.replace(/[^a-z0-9]/gi, '_')}.json`
      const filepath = path.join(individualDir, filename)
      fs.writeFileSync(filepath, JSON.stringify(activity, null, 2))
    })

    console.log(`Saved ${activities.length} individual activity files to ${individualDir}`)

    // Create a summary report
    const summary = this._createSummary(activities)
    const summaryPath = path.join(this.outputDir, 'summary.json')
    fs.writeFileSync(summaryPath, JSON.stringify(summary, null, 2))
    console.log(`Saved summary to ${summaryPath}`)

    return {
      allActivitiesPath,
      individualDir,
      summaryPath,
      count: activities.length
    }
  }

  /**
   * Creates a summary of activities
   */
  _createSummary (activities) {
    const summary = {
      totalActivities: activities.length,
      dateRange: {
        earliest: null,
        latest: null
      },
      sportTypes: {},
      totalDistance: 0,
      totalMovingTime: 0,
      totalElevationGain: 0
    }

    activities.forEach(activity => {
      // Date range
      const activityDate = new Date(activity.start_date)
      if (!summary.dateRange.earliest || activityDate < new Date(summary.dateRange.earliest)) {
        summary.dateRange.earliest = activity.start_date
      }
      if (!summary.dateRange.latest || activityDate > new Date(summary.dateRange.latest)) {
        summary.dateRange.latest = activity.start_date
      }

      // Sport types
      const sportType = activity.sport_type || activity.type
      summary.sportTypes[sportType] = (summary.sportTypes[sportType] || 0) + 1

      // Totals
      summary.totalDistance += activity.distance || 0
      summary.totalMovingTime += activity.moving_time || 0
      summary.totalElevationGain += activity.total_elevation_gain || 0
    })

    // Convert to more readable units
    summary.totalDistanceKm = (summary.totalDistance / 1000).toFixed(2)
    summary.totalMovingTimeHours = (summary.totalMovingTime / 3600).toFixed(2)

    return summary
  }

  /**
   * Main extraction method
   */
  async extract () {
    try {
      console.log('Starting Strava activities extraction...')

      // Ensure we have a valid access token
      if (!this.accessToken) {
        await this.refreshAccessToken()
      }

      // Fetch all activities
      const activities = await this.fetchActivities()

      // Save activities
      const result = await this.saveActivities(activities)

      console.log('\n✓ Extraction completed successfully!')
      console.log(`  Total activities: ${result.count}`)
      console.log(`  Output directory: ${this.outputDir}`)

      return result
    } catch (error) {
      console.error('✗ Extraction failed:', error.message)
      throw error
    }
  }
}

module.exports = StravaExtractor
