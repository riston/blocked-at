# Strava Activities Extractor

A Node.js tool to extract all your sport activities from Strava and save them to your local environment.

## Features

- ✓ Extracts all activities from your Strava account
- ✓ Automatic pagination (handles unlimited activities)
- ✓ Automatic access token refresh
- ✓ Saves activities as JSON files (both combined and individual files)
- ✓ Generates a comprehensive summary report
- ✓ Rate limiting to respect Strava API limits
- ✓ No external dependencies (uses only Node.js built-in modules)

## Prerequisites

1. **Node.js** version 8 or higher
2. **Strava API Application** - You need to create an API application on Strava

## Getting Started

### Step 1: Create a Strava API Application

1. Go to [Strava API Settings](https://www.strava.com/settings/api)
2. Click "Create App" or use an existing app
3. Fill in the required information:
   - **Application Name**: Your app name
   - **Category**: Choose appropriate category
   - **Website**: Can be `http://localhost`
   - **Authorization Callback Domain**: Use `localhost`
4. After creation, note down your:
   - **Client ID**
   - **Client Secret**

### Step 2: Get Your Initial Tokens

You need to authorize your application and get initial tokens. Here's how:

1. **Authorize Your Application**: Visit this URL in your browser (replace `YOUR_CLIENT_ID` with your actual Client ID):

```
https://www.strava.com/oauth/authorize?client_id=YOUR_CLIENT_ID&response_type=code&redirect_uri=http://localhost&approval_prompt=force&scope=activity:read_all
```

2. **Grant Access**: Click "Authorize" on the Strava page

3. **Get Authorization Code**: You'll be redirected to a URL like:
```
http://localhost/?state=&code=AUTHORIZATION_CODE&scope=read,activity:read_all
```
Copy the `AUTHORIZATION_CODE` from the URL

4. **Exchange Code for Tokens**: Use curl or any HTTP client to exchange the code for tokens:

```bash
curl -X POST https://www.strava.com/oauth/token \
  -d client_id=YOUR_CLIENT_ID \
  -d client_secret=YOUR_CLIENT_SECRET \
  -d code=AUTHORIZATION_CODE \
  -d grant_type=authorization_code
```

You'll receive a response with:
- `access_token` (expires in 6 hours)
- `refresh_token` (use this to get new access tokens)

### Step 3: Configure the Extractor

1. Copy the configuration template:
```bash
cp strava-extractor/config.template.json strava-config.json
```

2. Edit `strava-config.json` with your credentials:
```json
{
  "clientId": "12345",
  "clientSecret": "your_client_secret_here",
  "refreshToken": "your_refresh_token_here",
  "accessToken": "your_access_token_here",
  "outputDir": "./strava-activities"
}
```

**Note**: You only need to provide `refreshToken` OR `accessToken`. The refresh token is recommended as it doesn't expire.

### Step 4: Run the Extractor

**Using the CLI tool** (easiest):
```bash
node strava-extractor/cli.js strava-config.json
```

**Or programmatically**:
```javascript
const StravaExtractor = require('./strava-extractor')
const config = require('./strava-config.json')

const extractor = new StravaExtractor(config)
extractor.extract().then(result => {
  console.log('Extraction completed!', result)
}).catch(error => {
  console.error('Extraction failed:', error)
})
```

## Output

The extractor creates the following structure in your output directory:

```
strava-activities/
├── all-activities.json          # All activities in one file
├── summary.json                 # Summary statistics
└── individual/                  # Individual activity files
    ├── 123456-Morning_Run.json
    ├── 123457-Evening_Ride.json
    └── ...
```

### Summary Report

The `summary.json` file includes:
- Total number of activities
- Date range (earliest to latest activity)
- Sport types breakdown
- Total distance (km)
- Total moving time (hours)
- Total elevation gain (m)

## Configuration Options

| Option | Required | Description | Default |
|--------|----------|-------------|---------|
| `clientId` | Yes | Your Strava API Client ID | - |
| `clientSecret` | Yes | Your Strava API Client Secret | - |
| `refreshToken` | Yes* | OAuth refresh token | - |
| `accessToken` | Yes* | OAuth access token | - |
| `outputDir` | No | Directory to save activities | `./strava-activities` |

\* Either `refreshToken` or `accessToken` must be provided

## API Rate Limits

Strava API has the following rate limits:
- **100 requests per 15 minutes**
- **1,000 requests per day**

The extractor includes automatic rate limiting (1 second delay between requests) to stay within these limits. For most users, this is sufficient as you can fetch:
- 200 activities per request
- Up to 20,000 activities per day (1,000 requests × 200 activities)

## Troubleshooting

### "401 Unauthorized" Error

Your access token has expired. The extractor will automatically refresh it using your refresh token. If you only provided an `accessToken` without a `refreshToken`, you'll need to get a new token.

### "403 Forbidden" Error

Your application doesn't have the required permissions. Make sure you authorized your app with the `activity:read_all` scope.

### "429 Too Many Requests" Error

You've hit the rate limit. Wait 15 minutes and try again. The extractor includes delays to prevent this, but it can happen if you run multiple extractions quickly.

## Privacy & Security

- **Keep your config file secure**: The `strava-config.json` file contains sensitive credentials
- Add it to `.gitignore` to prevent accidental commits:
  ```bash
  echo "strava-config.json" >> .gitignore
  ```
- Your data is stored locally and never sent to any third-party services

## Examples

### Filter Activities by Date

After extraction, you can easily filter activities using Node.js:

```javascript
const fs = require('fs')
const activities = JSON.parse(fs.readFileSync('./strava-activities/all-activities.json'))

// Get all activities from 2024
const activities2024 = activities.filter(a =>
  new Date(a.start_date).getFullYear() === 2024
)

console.log(`Activities in 2024: ${activities2024.length}`)
```

### Find Longest Run

```javascript
const fs = require('fs')
const activities = JSON.parse(fs.readFileSync('./strava-activities/all-activities.json'))

const runs = activities.filter(a => a.sport_type === 'Run')
const longestRun = runs.reduce((max, a) =>
  a.distance > max.distance ? a : max, runs[0]
)

console.log(`Longest run: ${longestRun.name} - ${(longestRun.distance / 1000).toFixed(2)} km`)
```

## License

This tool is provided as-is. Use it in accordance with Strava's API Terms of Service.

## Support

For issues and questions:
1. Check the Strava API documentation: https://developers.strava.com/docs/
2. Review the troubleshooting section above
3. Open an issue in the repository

## Credits

Built for athletes who want to own their data locally.
