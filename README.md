# trakite.local
trakite.net local play

A rebuild of trakite.net, a Bulgarian browser strategy game set in ancient Thrace that was online from about 2006 to 2011. It uses the game's original logo, frames and textures. The game is in Bulgarian.

**Play: https://bi-br.github.io/trakite.local/**

- Everyone plays their own game against 100 computer rulers. There is no server.
- Accounts and progress stay in the browser you play in. **Помощ > Свали града** saves your town as a file. Choose that file on the front page of another browser or device to open it there; the game asks before it replaces a town with the same ruler.
- To start, type a name and press **Играй**. No email is needed. Passwords are switched off for now, so anyone using the same browser can open any town in it by its name; `PASSWORDS` in `ui.js` turns them back on.
- The world is 31 × 31 blocks and the map shows 11 × 11 of them. Move with the arrows on the map or the keyboard; **Моят град** returns to your town. Point at a town, or tap it, to see its name and fame.
- **Помощ > Тест** adds resources for testing, never above the storage limit. Everyone sees it for now; `TEST_MENU` in `ui.js` switches it off.
- To play offline, choose **Code > Download ZIP**, unpack it and open `index.html`.

| File | What it is |
| --- | --- |
| `index.html`, `style.css` | Page and styling |
| `ui.js` | Screens, accounts and saving |
| `gfx.js` | Which picture belongs to what, and where it stands |
| `game.js` | Game rules; comments mark each value as original or a guess |
| `images/` | Original graphics from 2010, exactly as saved by the Internet Archive |
| `images/new/` | New pictures of buildings, people, soldiers and discoveries, made for this rebuild |
| `original/` | Older 2006 graphics and icon, and the original style sheets; kept for preservation, the game does not load them |

The original town, map and building pictures were not saved in the archive, except as three small screenshots, so those are new drawings, made to match the screenshots. The in-game page **Оригинал и догадки** lists what is original and what was filled in. It opens with **Промени**, the change log: every update of the game adds a line with the next version number (0.1, 0.2 ... 0.9, 0.10) to `CHANGES` in `ui.js`. The newest number shows at the bottom of every page.
