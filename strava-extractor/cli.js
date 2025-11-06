#!/usr/bin/env node

const fs = require('fs')
const path = require('path')
const StravaExtractor = require('./index')

/**
 * CLI tool for extracting Strava activities
 */
async function main () {
  console.log('╔════════════════════════════════════════╗')
  console.log('║   Strava Activities Extractor v1.0    ║')
  console.log('╚════════════════════════════════════════╝\n')

  // Check for config file
  const configPath = process.argv[2] || './strava-config.json'

  if (!fs.existsSync(configPath)) {
    console.error('✗ Configuration file not found!')
    console.error(`  Looking for: ${path.resolve(configPath)}`)
    console.error('\nPlease create a configuration file with your Strava API credentials.')
    console.error('You can use the template: strava-extractor/config.template.json\n')
    console.error('Usage: node strava-extractor/cli.js [path-to-config.json]')
    process.exit(1)
  }

  // Load configuration
  let config
  try {
    const configContent = fs.readFileSync(configPath, 'utf8')
    config = JSON.parse(configContent)
  } catch (error) {
    console.error('✗ Failed to load configuration:', error.message)
    process.exit(1)
  }

  // Validate configuration
  const requiredFields = ['clientId', 'clientSecret']
  const missingFields = requiredFields.filter(field => !config[field] || config[field] === 'YOUR_CLIENT_ID' || config[field] === 'YOUR_CLIENT_SECRET')

  if (missingFields.length > 0) {
    console.error('✗ Missing required configuration fields:')
    missingFields.forEach(field => console.error(`  - ${field}`))
    console.error('\nPlease update your configuration file with valid Strava API credentials.')
    process.exit(1)
  }

  if (!config.refreshToken && !config.accessToken) {
    console.error('✗ You must provide either a refreshToken or an accessToken')
    process.exit(1)
  }

  // Initialize extractor
  const extractor = new StravaExtractor(config)

  // Run extraction
  try {
    const result = await extractor.extract()

    console.log('\n╔════════════════════════════════════════╗')
    console.log('║         Extraction Summary             ║')
    console.log('╚════════════════════════════════════════╝')

    // Load and display summary
    const summaryPath = path.join(config.outputDir || './strava-activities', 'summary.json')
    if (fs.existsSync(summaryPath)) {
      const summary = JSON.parse(fs.readFileSync(summaryPath, 'utf8'))
      console.log(`\nTotal Activities: ${summary.totalActivities}`)
      console.log(`Date Range: ${summary.dateRange.earliest} to ${summary.dateRange.latest}`)
      console.log(`Total Distance: ${summary.totalDistanceKm} km`)
      console.log(`Total Moving Time: ${summary.totalMovingTimeHours} hours`)
      console.log(`Total Elevation Gain: ${summary.totalElevationGain.toFixed(2)} m`)
      console.log('\nSport Types:')
      Object.entries(summary.sportTypes).forEach(([sport, count]) => {
        console.log(`  - ${sport}: ${count}`)
      })
    }

    console.log('\n✓ All done! Your activities have been saved locally.')
  } catch (error) {
    console.error('\n✗ An error occurred during extraction:')
    console.error(`  ${error.message}`)
    if (error.stack) {
      console.error('\nStack trace:')
      console.error(error.stack)
    }
    process.exit(1)
  }
}

// Run CLI
main()
