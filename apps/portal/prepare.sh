#!/bin/bash
set -eu
cd "$(dirname "$0")"
release="${1:-../../dist/github/v0.7.21}"
out="$PWD/.tools"
mkdir -p "$out"
cd "$release"
shasum -a 256 -c REACT-SHA256SUMS
shasum -a 256 -c SHA256SUMS
tar xzf astryx-vue3-v0.7.21.tar.gz -C "$out"
tar xzf astryx-react-v0.7.21.tar.gz -C "$out" astryx-react/node_modules/@astryxdesign/{core,theme-neutral,theme-stone,theme-matcha,theme-butter,theme-chocolate,theme-y2k,theme-gothic} astryx-react/runtime/1a8411f8faec8aba/lucide-react
