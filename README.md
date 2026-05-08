# Rendered HTML Exporter

This is a loadable Edge MV3 extension that exports the rendered HTML of the current page.

## Features

- Copy rendered HTML to the clipboard
- Download rendered HTML as an `.html` file

## Load

1. Open `edge://extensions`
2. Enable Developer mode
3. Click Load unpacked
4. Select `edge-text-exporter`

## Use

1. Open the target page and wait for rendering to finish
2. Click the extension icon
3. Choose Copy HTML or Download HTML

## Notes

- The export source is `document.documentElement.outerHTML`
- `script` tags are removed, and inline event handlers plus `javascript:` links are cleaned
- This is closer to the final DOM you see in F12 than `view-source`
- Edge blocks injection on some pages such as `edge://` and extension pages
