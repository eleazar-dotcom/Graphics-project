# Solar System

An interactive 3D model of the solar system built with [Three.js](https://threejs.org/). The Sun and eight planets orbit at different speeds, and you can fly around, follow any body, and change the pace.

Everything is generated in code. There are no image files, so the project is just four small files.

## Run it

ES modules need a web server, so double-clicking `index.html` won't work. From this folder:

```bash
python3 -m http.server 8000
```

Then open <http://localhost:8000>.

## Host it on GitHub Pages

1. Push these files to a repository.
2. Go to **Settings → Pages**, choose the `main` branch and the root folder, and save.
3. Your model will be live at `https://<your-username>.github.io/<repo-name>/`.

## Controls

- Drag to orbit, scroll or pinch to zoom
- Pick a body at the bottom to follow it
- Pause or play, and change the speed with the slider
- Toggle orbit lines and labels

## Files

| File | Purpose |
| --- | --- |
| `index.html` | Page structure and Three.js import map |
| `style.css` | Layout and look |
| `main.js` | Scene, planets, orbits and interaction |

## Notes

Sizes and distances are stylised so every planet stays visible. Orbital speeds follow the planets' real relative periods, softened so the outer planets still move.
