# NutriScore Chrome Extension

Analyze your grocery cart's nutritional value before checkout.

## Installation (Developer Mode)

1. Open Chrome and navigate to `chrome://extensions`
2. Enable **Developer mode** (toggle in the top right)
3. Click **Load unpacked**
4. Select the `extension/` folder from this project

## Usage

1. Create a health profile at the NutriScore dashboard
2. Navigate to a supported supermarket cart page
3. Click the NutriScore extension icon
4. Click **Analyze Cart** to get your personalized health score

## Supported Supermarkets

- Amazon Fresh
- Walmart Grocery
- Instacart
- Kroger
- Target
- Costco
- Whole Foods Market
- Safeway

## Configuration

The extension connects to the NutriScore dashboard at `https://nutriscore.replit.app`.

If you're running locally, update `API_BASE` and `DASHBOARD_BASE` in `popup.js`.

## Files

- `manifest.json` — Extension manifest (Manifest V3)
- `popup.html` / `popup.js` — Extension popup UI and logic
- `content.js` — Cart item detection script injected into supermarket pages
- `background.js` — Service worker for badge updates and messaging
- `icons/` — Extension icons (16px, 48px, 128px)
