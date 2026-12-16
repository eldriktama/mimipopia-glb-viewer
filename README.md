# MIMIPOPIA GLB Inspector

A lightweight browser-based GLB viewer and structural inspector. It loads a selected `.glb` file locally in the browser; the model is not uploaded to this repository or a server.

## Features
- Interactive 3D preview with camera presets, orbit, zoom and pan.
- Skeleton overlay for visible bone hierarchy.
- Animation clip selector with play, pause and resume.
- Structural diagnostics: mesh count, skins, unique joint names, materials and detected textures.
- Lists embedded animation clips with duration and track count.

## Use
1. Open the published GitHub Pages site.
2. Tap **PILIH FILE GLB** and select a `.glb` file on your phone or computer.
3. Inspect the model from multiple camera angles.
4. Toggle **TAMPILKAN TULANG** and test each animation clip.

## Limitations
- Three.js is loaded from jsDelivr, so an internet connection is required.
- Maximum file size: 200 MB.
- A successful preview or animation playback is not approval of anatomy, topology, deformation quality, texture quality, rig correctness or production readiness.
- Joint count is based on unique joint names found on skinned meshes; it is not a complete rig quality score.
- This repository contains viewer code only. Character assets and reference images are not included.
