# List the available recipes
default:
    @just --list

# Install this checkout globally as a real copy (not a symlink), the same shape `npm i -g presentomatic` produces
install:
    npm i -g . --install-links

# Serve the bundled example presentation (extra args go to `serve`, e.g. `just example -p 8080`)
example *args:
    node presentomatic.js serve example-presentation {{ args }}
