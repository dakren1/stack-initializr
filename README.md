# stack-initializr

Website that turns a JSON description of a backend into a ready-to-run project, generated in the browser.

**Live site:** https://dakren1.github.io/stack-initializr/

## How it works

1. Copy the prompt and give it to any AI together with a description of your project.
2. Paste the JSON spec the AI returns. The page validates it and explains any problem.
3. Download the ZIP. Nothing is uploaded: validation and generation run in your browser.

The schema, prompt, engine and templates live in [stack-initializr-core](https://github.com/dakren1/stack-initializr-core), included here as the `core` git submodule.

## Develop

```sh
git clone --recurse-submodules https://github.com/dakren1/stack-initializr.git
cd stack-initializr
npm install
npm run dev
```

The dev server prints the local URL; the site lives under `/stack-initializr/`.

To use newer templates, update the submodule and commit the new pointer:

```sh
git -C core pull origin main
git add core
```

## Deploy

Every push to `main` builds the site and publishes it to GitHub Pages (`.github/workflows/deploy.yml`).

## License

[MIT](LICENSE). The code you generate is yours, with no attribution required.
