# From a silhouette to solid geometry

## Choose measurements that control recognition

Pick a reliable length. In a nearly frontal elevation, a 12 m entrance spanning 60 pixels
makes a 210 pixel facade roughly 42 m wide. This ratio only holds on the same plane.
Check depth in plan or an independent view. Never borrow a horizontal scale for a tilted
vertical face. Record each inferred measurement and the assumption behind it.

Draw a height schedule from pavement to apex. For example a 60 m clock tower may change
section at 4, 37, 48, 54 and 60 m. Divide a stacked composition at those breaks. Recess
the shaft inside its cornices. A second view should show the correct depth and setback.
Do not increase an entire building's height to make a thin spire visible.

## Recipe

Run the fictional lighthouse demo and inspect its recipe.json. All lengths are metres.
The top-level object has a name, a positive height, a signature sentence, a colors map
of named opaque #RRGGBB finishes, a parts list, and arrays of sources and estimates.
List evidence with its scope and attribution. Use an empty estimates array for an
exact brief. For invented work, state that explicitly in sources.

Optional site metadata has numeric lat, lon and heading. Heading is clockwise from true
north in degrees in [0, 360). Keep the coordinate origin at the intended insertion point.
Author in local east, north, up. At zero heading a positive north offset points north.
The compiler writes [east, up, -north] as glTF XYZ and keeps the site in the manifest.
Apply heading and terrain elevation once in the host. Geometry starts at ground zero.

Each part has a slot matching a color and one of four constructions.

- **sections** is an array of 2–128 rows in strictly increasing height order. Each row is
  [height, width, depth, east, north, rotation]. The last three default to zero. Width and
  depth are full spans. Rotation is counterclockwise about the row center in degrees as
  viewed from above. Offset successive rows to lean, taper their widths to make roofs,
  or add intermediate rows to twist gradually. For a sharp tip use a small positive width.
  For an abrupt setback, end one solid and start a narrower one at the same height.
- **beam** is [start, end, width]. Each end is a local three-vector. The square section
  lies perpendicular to the axis, so inclined braces can extend past their endpoints.
  Seat them inside supports. A beam running from ground level at an angle can dip below zero.

- **grid** is a rectangular array of 2–128 rows and 2–128 columns of local three-vectors.
  Use it with **offset**, a single three-vector giving the displacement to the other skin.
  Use successive cross sections for a shell, canopy or bowed facade. The compiler joins
  the two surfaces and closes the perimeter. The offset must pass through every triangle
  from the same side. Split overhangs into panels where this would change. Avoid overlapping
  patches and check for self-intersections. The optional integer farStep sets the stride
  along both axes at distance (1–8, default 2). Sampling starts at zero and always
  includes the last index. Keep peaks on retained samples. Use 1 for critical outlines,
  or 4 for dense smooth panels after checking the distant silhouette.

A shallow vault extending two metres north, with a 20 cm vertical skin, can use this part.
Use a matching slot and add supports. A grid with three columns would lose its middle ridge
in the far model, so this example uses five.

```json
{
  "slot": "shell",
  "grid": [
    [[-2,0,3],[-1,0,3.75],[0,0,4],[1,0,3.75],[2,0,3]],
    [[-2,2,3],[-1,2,3.75],[0,2,4],[1,2,3.75],[2,2,3]]
  ],
  "offset": [0,0,0.2]
}
```

- **facets** accepts authored triangles in local east, north, up metres. Use only geometry
  you have permission to process. Each row holds three consecutive points as nine numbers
  in outward counterclockwise order. For example, one south-facing triangle uses
  `{"slot":"wall","facets":[[0,0,0,1,0,0,1,0,1]]}`. Supply all faces of a solid yourself.
  Keep the original editable generator. Flatten transforms before writing these rows.
  The compiler recomputes face normals and shares identical vertices within a material.
  It rejects collapsed triangles. Inspect intersections and orientation separately.

Use nearOnly for close details and farOnly for a simplified substitute. Never enable both
on one part. Keep the same origin, roof height and ground contact in both versions.

For sections, four sides make a rectangle by default. Set sides to 5–96 for an elliptical polygon
sampled from the positive east axis. Use multiples of eight for consistent extents.
Repeat identical parts with repeat, an integer from 1 to 512. Copy i rotates around the
origin by i × turn degrees, then translates by i × step, starting at i = 0. Step is a
three-vector. This supports perimeter fins, stacked floors and repeated spans.

## Design the voids

- For a bridge, keep the deck, abutments and crossing in both levels. Split the piers
  around the water. A parabolic cable between equal-height pylons follows
  z(t) = top − 4 × sag × t × (1 − t). Join samples with beams, then add vertical hangers.
- For a domed hall, use section heights spring + rise × sin(t) and widths diameter × cos(t)
  sampled from 0 to just below 90 degrees. Keep the drum and roof distinct.
- For an open court, assemble four wings. For a gate, split the opening into two piers
  and a lintel. The compiler joins convex sections and performs no boolean subtraction.
- For a lattice tower, keep the legs, narrowing waist, decks and mast. Add diagonals only
  after the open gaps read correctly from an oblique angle.

## Choose detail by projected size

A feature of width w on a building of height H projects to roughly w × P / H pixels when
the building is P pixels tall. At 80 pixels, a 0.35 m rib on a 67 m roof spans 0.42 pixels.
Mark those ribs nearOnly. Keep the shell and glazing. At 500 pixels each rib covers
2.6 pixels and helps the close view. Avoid tiny overlays on coplanar faces.

Each section pair produces two outward triangles per edge. The two end caps contribute
2 × (sides − 2) triangles per solid. The far model removes nearOnly parts and reduces
polygons with at least 12 sides to about half, rounded up to a multiple of four.
Flat normals preserve creases. The writer groups faces by named slot, converts sRGB to
linear color and embeds the complete mesh in one binary file for each level.

Both levels must touch zero and reach the declared height within one millimetre.
The far level must have fewer triangles. Each horizontal bound may shift by at most 5%
of its near span plus 1 cm. The compiler caps each level at 100,000 triangles.
These tests cannot detect an isolated floating ornament or a swapped facade. Inspect
the two images and check the real placement separately. The preview uses a depth buffer,
flat lighting and model coordinates, so it cannot certify terrain or final materials.
