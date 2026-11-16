# What's new in Kookie Flow

Each day groups its changes as Major, Minor or Quiet. Major is a new product or a change to what it is. Minor is a change you notice when you use it. Quiet is a small touch, or how the work is made.

## November 16

### Minor

- **Kookie pink.** The docs and Kookie Studio use Kookie's pink as their accent, and the K logo is pink. The K's long stroke now runs the full height of the letter.

## November 11

### Minor

- **Fit the view can glide.** `fitView({ duration })` moves the camera smoothly to the fit, and stops if you pan or zoom on the way.
- **Add and remove can be undone.** The `useGraph` helpers `addEntity`, `removeEntity`, `addEdge` and `removeEdge` each record an undo step.
- **Pasted frames keep their children.** A copied frame arrives with its own nodes and reroute points, not the original's.
- **Dropped files land where you drop them.** A file dropped on a dialog over the canvas is no longer added to the canvas.
- **Page not found follows dark mode.** The 404 page was white for visitors in dark mode.

### Quiet

- **Docs: check a save, and skins.** The Saving chapter covers checking a save before loading it, and a new Skins chapter covers changing the look.
- **Code in JetBrains Mono.** The docs set code in a font the live site can ship.
- **Two font presets removed.** `'roboto'` and `'source-serif'` only ever drew Inter.

## November 3

### Quiet

- **Hero in a laptop.** The front-page hero sits in a laptop frame on a grey gradient.
- **Studio security patches.** Studio takes fixes for a critical sign-in advisory and two library advisories.

## October 21

### Minor

- **Front-page hero.** The docs front page opens with a live graph: a Generate node wired into the picture it made.

### Quiet

- **Work-in-progress notice at the top.** The notice sits above every page instead of on two, and stays dismissed after a reload.

## October 16

### Minor

- **Zoomed-out boards.** When you zoom out, edges thin to fine lines and cards keep a clear edge.

### Quiet

- **Skin package renamed.** The skin package is now `@kushagradhawan/kookie-flow-skin`, and its export is `skin`.

## October 15

### Minor

- **Swappable skins.** The glass look is its own skin package. The canvas reads colors, sizes and materials from the skin.
- **New docs address.** The docs live at flow.kookie.design, with the K mark and a work-in-progress notice.

### Quiet

- **Old package removed.** The all-in-one `@kushagradhawan/kookie-flow` package is gone. Use the core, WebGL and React packages.
- **Kookie Flow vs React Flow.** A new study compares the two for Womp.

## October 14

### Quiet

- **No motion.** Canvas controls appear at once, to match Kookie UI.

## September 25

### Quiet

- **Three packages.** Kookie Flow splits into core, WebGL and React packages.

## September 19

### Minor

- **Studio agent.** Studio has an agent panel in every graph, and Home asks the agent.

## September 17

### Minor

- **Studio models and templates.** Studio adds a models catalogue, model pages and curated templates. Graphs move to /graphs.

## September 15

### Major

- **Studio app.** Studio is a node app built on Kookie Flow, with accounts, a prepaid balance through Stripe, and generation jobs that keep running when the tab closes.

## September 11

### Minor

- **Media on the canvas.** Pictures, video and 3D models sit on the canvas with glass controls. Paste a picture and it appears.
- **Drawing.** A pen draws ink on the canvas.
- **Editing tools.** Undo and redo, alignment guides, align and distribute, and keyboard moves for nodes.
- **Node previews and progress.** A node can show what it produced, and its outline shows progress.

## September 10

### Minor

- **New look.** Nodes are floating squircle cards with a typographic header, edges glow, and the grid is dots. The bundled font is Inter.

## September 9

### Minor

- **Runs on Kookie UI.** Kookie Flow moves to Kookie UI, and widgets and labels draw in WebGL.
