# BF6 Stats Companion

A Chrome extension that lets you compare your Battlefield 6 Battle Royale stats with friends directly on [tracker.gg](https://tracker.gg/bf6).

<img width="1979" height="746" alt="image" src="https://github.com/user-attachments/assets/0dd8bee2-fc0f-46ff-97e1-b5023db03f56" />


## Features

- **Track Your Stats** - View your Battle Royale K/D, Win Rate, Wins, and more
- **Compare with Friends** - Add friends by their tracker.gg profile URL or ID
- **Squad Insights** - See who has the best K/D, squad averages, and rankings
- **Real-time Data** - Stats are extracted directly from tracker.gg pages
- **Non-intrusive UI** - Floating button that expands into a sleek panel

## Installation

### From Source (Developer Mode)

1. Clone this repository:
   ```bash
   git clone https://github.com/yourusername/bf6-stats-companion.git
   ```

2. Open Chrome and navigate to `chrome://extensions`

3. Enable **Developer mode** (toggle in the top right)

4. Click **Load unpacked** and select the cloned folder

5. Visit any [tracker.gg/bf6 profile](https://tracker.gg/bf6) to start using the extension

## Usage

1. **Navigate** to any Battlefield 6 profile on tracker.gg
2. **Click** the orange floating button in the bottom-left corner
3. **Track** the current profile by clicking "+ Track"
4. **Add friends** using their tracker.gg profile URL or numeric ID
5. **Compare** stats in the comparison table
6. **Refresh** to update all tracked stats

### Adding Friends

You can add friends using either:
- Full URL: `https://tracker.gg/bf6/profile/1234567890/overview`
- Profile ID: `1234567890`

## Stats Tracked

| Stat | Description |
|------|-------------|
| K/D | Kill/Death ratio in Battle Royale |
| Win % | Win rate percentage |
| Wins | Total Battle Royale wins |
| Matches | Total matches played |
| Kills | Total kills |

## Project Structure

```
bf6-stats-companion/
├── manifest.json          # Extension manifest (V3)
├── background/
│   └── service-worker.js  # Background service worker for API calls
├── content/
│   ├── content.js         # Content script injected into tracker.gg
│   └── content.css        # Styles for the floating UI
├── popup/
│   ├── popup.html         # Extension popup (alternative UI)
│   ├── popup.js           # Popup logic
│   └── popup.css          # Popup styles
└── icons/
    ├── icon-16.png
    ├── icon-48.png
    └── icon-128.png
```

## How It Works

1. **Content Script** - Injected into tracker.gg pages, extracts stats from `window.__INITIAL_STATE__` or the DOM
2. **Service Worker** - Fetches stats for profiles not on the current page via HTML scraping
3. **Local Storage** - Persists tracked profiles and cached stats using Chrome's storage API

## Development

### Prerequisites

- Google Chrome
- Basic knowledge of Chrome extension development

### Local Development

1. Make changes to the source files
2. Go to `chrome://extensions`
3. Click the refresh icon on the extension card
4. Reload the tracker.gg page to test changes

### Key Files

- `content/content.js` - Main logic for extracting and displaying stats
- `background/service-worker.js` - Handles fetching stats for remote profiles
- `content/content.css` - All styling for the injected UI

## Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

1. Fork the repository
2. Create your feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## Disclaimer

This extension is not affiliated with, endorsed by, or connected to Electronic Arts, DICE, or Tracker Network. Battlefield is a registered trademark of Electronic Arts. All game data is provided by [tracker.gg](https://tracker.gg).

## Acknowledgments

- [Tracker Network](https://tracker.gg) for providing the stats platform
- The Battlefield community

---

**Enjoy fragging with data!**
