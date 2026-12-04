# Cherry Studio Adapter

This adapter turns Cherry Studio into a translucent frosted-glass workspace powered by the live SkyGlass weather and astronomy backdrop. No client files or installers are modified.

## Setup (2 Steps)

1. Start the local SkyGlass engine:

```bash
npm start
```

2. Open Cherry Studio, go to Settings -> Display Settings -> Custom CSS, and paste this single line:

```css
@import url("http://127.0.0.1:47890/adapters/cherry-studio/theme.css");
```

Save and reload or toggle theme mode if needed. Switching cities in `http://127.0.0.1:47890` automatically updates the backdrop and top HUD bar served to Cherry Studio.
