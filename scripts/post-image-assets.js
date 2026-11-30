const fs = require('fs');
const path = require('path');

const markdownImagePattern = /!\[[^\]]*\]\((?:\.\/)?(image\/[^)\s]+)(?:\s+["'][^"']*["'])?\)/g;

function listFiles(directory, predicate = () => true) {
  if (!fs.existsSync(directory)) return [];

  return fs.readdirSync(directory, { withFileTypes: true }).flatMap(entry => {
    const fullPath = path.join(directory, entry.name);
    return entry.isDirectory()
      ? listFiles(fullPath, predicate)
      : predicate(fullPath) ? [fullPath] : [];
  });
}

hexo.extend.generator.register('post-image-assets', function() {
  const postsDirectory = path.join(this.source_dir, '_posts');
  const imageDirectory = path.join(postsDirectory, 'image');
  const markdownFiles = listFiles(postsDirectory, file => file.endsWith('.md'));
  const missingImages = [];

  for (const markdownFile of markdownFiles) {
    const markdown = fs.readFileSync(markdownFile, 'utf8');

    for (const match of markdown.matchAll(markdownImagePattern)) {
      const reference = match[1].replaceAll('/', path.sep);
      const sourcePath = path.resolve(postsDirectory, reference);

      if (!fs.existsSync(sourcePath)) {
        missingImages.push(
          `${path.relative(postsDirectory, markdownFile)} -> ${match[1]}`
        );
      }
    }
  }

  if (missingImages.length) {
    throw new Error(
      `Missing post images:\n${missingImages.map(item => `- ${item}`).join('\n')}`
    );
  }

  return listFiles(imageDirectory).map(sourcePath => {
    const relativePath = path.relative(imageDirectory, sourcePath).split(path.sep).join('/');

    return {
      path: `image/${relativePath}`,
      data: {
        modified: true,
        data: () => fs.createReadStream(sourcePath)
      }
    };
  });
});
