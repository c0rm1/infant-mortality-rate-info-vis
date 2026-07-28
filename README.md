# Ireland Infant Mortality Rate Visualization

## Overview
This interactive dashboard visualizes infant mortality rates across Ireland using CSO (Central Statistics Office) data. The visualization allows users to explore temporal trends, regional variations, and different mortality metrics through an interactive map and multiple chart types.

## Dataset
- **Source**: CSO Table VSA94 — Stillbirths & Infant Mortality
- **Period**: 2011-2023
- **Geographic Coverage**: All counties of Ireland
- **Metrics**: Infant Mortality Rate, Neonatal Mortality Rate, Stillbirths Rate, Perinatal Mortality Rate

## Running the Application

### Method 1: Using Python Server (Recommended)
1. Ensure Python 3.x is installed on your system
2. Open a terminal/command prompt
3. Navigate to the project directory
4. Run the server:
   ```bash
   python serve.py
   ```
5. Open your web browser and go to: http://localhost:8000
6. Press Ctrl+C in the terminal to stop the server

### Method 2: Using Batch File (Windows)
1. Double-click the `start-server.bat` file
2. The server will start automatically
3. Open your web browser and go to: http://localhost:8000
4. Close the command window to stop the server

## Features
- **Interactive Map**: Hover over counties to see detailed statistics
- **Temporal Controls**: Use the year slider to explore data from 2011-2023
- **Multiple Metrics**: Switch between different mortality rate statistics
- **Colorblind Support**: Four color vision modes (Normal, Deuteranopia, Protanopia, Greyscale)
- **Pinned Comparisons**: Click counties to pin them for side-by-side comparison
- **Scatter Plot**: View births vs deaths relationships
- **Responsive Design**: Works on desktop and tablet devices

## Interaction Guide
- **Hover**: Move your mouse over counties to see local data
- **Click**: Click on counties to pin them for comparison
- **Year Slider**: Drag to change the year being displayed
- **Metric Buttons**: Click to switch between different statistics
- **Color Modes**: Choose color schemes for different vision types
- **Scatter Plot**: Click the scatter plot button for additional analysis

## File Structure
- `serve.py` - Python HTTP server with CORS support
- `index.html` - Main application interface
- `app.js` - Core visualization logic and interactions
- `data.js` - Processed CSO data for visualization
- `styles.css` - Styling and responsive design
- `ireland-counties.json` - Geographic boundaries for Irish counties
- `cso_data.json` - Raw CSO data (for reference)

## Technical Details
- **Frontend**: HTML5, CSS3, JavaScript (ES6+)
- **Visualization Library**: D3.js v7
- **Geographic Data**: TopoJSON format
- **Server**: Python HTTP server with CORS headers
- **Compatibility**: Modern browsers (Chrome, Firefox, Safari, Edge)

## Troubleshooting
- **Port 8000 in use**: The server will automatically find an available port
- **Data not loading**: Check that all JSON files are present in the directory
- **Map not displaying**: Ensure D3.js and topojson-client are loading from CDN
- **Performance**: Large datasets may load slowly on first visit

## Assignment Submission
This project was created for COMP20050 Information Visualization Assignment 2 and demonstrates:
- Novel visualization of Irish public health data
- Interactive exploration capabilities
- Accessibility considerations (colorblind modes)
- Multiple coordinated views
- Clear insight generation from complex datasets
