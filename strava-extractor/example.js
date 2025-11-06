/**
 * Example usage of the Strava Extractor
 *
 * This script demonstrates how to use the Strava extractor programmatically
 */

const StravaExtractor = require('./index')

// Load your configuration
// You can either require a JSON file or define the config inline
const config = {
  clientId: 'YOUR_CLIENT_ID',
  clientSecret: 'YOUR_CLIENT_SECRET',
  refreshToken: 'YOUR_REFRESH_TOKEN',
  // Optional: provide an access token if you already have one
  // accessToken: 'YOUR_ACCESS_TOKEN',
  outputDir: './strava-activities'
}

// Create an instance of the extractor
const extractor = new StravaExtractor(config)

// Run the extraction
async function run () {
  try {
    console.log('Starting extraction...')
    const result = await extractor.extract()

    console.log('\n✓ Extraction completed successfully!')
    console.log(`  Total activities extracted: ${result.count}`)
    console.log(`  Saved to: ${result.allActivitiesPath}`)
    console.log(`  Summary: ${result.summaryPath}`)
    console.log(`  Individual files: ${result.individualDir}`)

    // You can now process the activities further
    const fs = require('fs')
    const activities = JSON.parse(fs.readFileSync(result.allActivitiesPath))

    // Example: Filter runs only
    const runs = activities.filter(a => a.sport_type === 'Run')
    console.log(`\n  Total runs: ${runs.length}`)

    // Example: Calculate total distance for runs
    const totalRunDistance = runs.reduce((sum, a) => sum + (a.distance || 0), 0)
    console.log(`  Total run distance: ${(totalRunDistance / 1000).toFixed(2)} km`)
  } catch (error) {
    console.error('✗ Extraction failed:', error.message)
    process.exit(1)
  }
}

// Execute the extraction
run()
