/**
 * Tests for the Day 7 upload handling: validation, Canvas
 * compression, simulated progress, thumbnails and removal.
 * The uploader has no step yet (Step 7 lands Days 9-11), so these
 * run against the dev-only harness page at /dev-uploads.html.
 *
 * Files are built in the app window (canvas needs the browser) and
 * handed to selectFile as { contents, fileName, mimeType }: a File
 * object created in the app window does not survive the trip to
 * selectFile, it arrives as {}.
 */

const MB = 1024 * 1024;

function toFileSpec(buffer, name, mimeType) {
  return { contents: Cypress.Buffer.from(buffer), fileName: name, mimeType };
}

/** A small solid-colour JPEG: under 2 MB and under 1200 px wide, so no compression. */
function makeSmallImage(win, name) {
  return new Promise((resolve) => {
    const canvas = win.document.createElement('canvas');
    canvas.width = 800;
    canvas.height = 600;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#3b82f6';
    ctx.fillRect(0, 0, 800, 600);
    canvas.toBlob(
      async (blob) => resolve(toFileSpec(await blob.arrayBuffer(), name, 'image/jpeg')),
      'image/jpeg',
      0.9,
    );
  });
}

/**
 * A large noise PNG: random pixels barely compress, so the file lands
 * between 2 MB and 5 MB. Tries 1200x900 first, then 1400x1050, and
 * fails loudly if neither lands in range.
 */
function makeLargeImage(win, name) {
  const sizes = [
    [1200, 900],
    [1400, 1050],
  ];
  const trySize = ([width, height]) =>
    new Promise((resolve) => {
      const canvas = win.document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      const imageData = ctx.createImageData(width, height);
      const data = imageData.data;
      for (let i = 0; i < data.length; i += 4) {
        data[i] = Math.floor(Math.random() * 256);
        data[i + 1] = Math.floor(Math.random() * 256);
        data[i + 2] = Math.floor(Math.random() * 256);
        data[i + 3] = 255;
      }
      ctx.putImageData(imageData, 0, 0);
      canvas.toBlob(
        async (blob) => resolve(toFileSpec(await blob.arrayBuffer(), name, 'image/png')),
        'image/png',
      );
    });
  return trySize(sizes[0]).then((file) => {
    if (file.contents.length > 2 * MB && file.contents.length < 4.8 * MB) return file;
    return trySize(sizes[1]).then((bigger) => {
      if (bigger.contents.length > 2 * MB && bigger.contents.length < 4.8 * MB) return bigger;
      throw new Error(
        `large test image landed at ${file.contents.length} / ${bigger.contents.length} bytes, expected 2-4.8 MB`,
      );
    });
  });
}

function makeFile(win, name, type, content) {
  return toFileSpec(Cypress.Buffer.from(content), name, type);
}

function selectFor(docType, file) {
  cy.get(`[data-testid="uploader-${docType}"] input[type="file"]`).selectFile(file, { force: true });
}

describe('Document uploads', () => {
  beforeEach(() => {
    cy.visit('/dev-uploads.html');
    cy.contains('Upload harness (dev only)');
  });

  it('uploads a small photo with a thumbnail and no compression note', () => {
    cy.window().then((win) => makeSmallImage(win, 'small-photo.jpg')).then((file) => {
      expect(file.contents.length).to.be.lessThan(2 * MB);
      selectFor('photo', file);
    });
    cy.get('[data-testid="uploader-photo"]').within(() => {
      cy.contains('small-photo.jpg');
      cy.get('img[alt="small-photo.jpg"]').should('exist');
      cy.contains('Compressed from').should('not.exist');
      cy.contains('Uploaded · 1 file');
    });
  });

  it('compresses a 3 MB image under 2 MB and shows both sizes', () => {
    cy.window().then((win) => makeLargeImage(win, 'big-scan.png')).then((file) => {
      expect(file.contents.length).to.be.greaterThan(2 * MB);
      selectFor('panCopy', file);
    });
    cy.get('[data-testid="uploader-panCopy"]').within(() => {
      cy.contains('big-scan.png');
      cy.contains('Compressed from').invoke('text').then((text) => {
        const from = /from ([\d.]+) (KB|MB)/.exec(text);
        const to = /to ([\d.]+) (KB|MB)/.exec(text);
        assert.isNotNull(from, 'original size shown');
        assert.isNotNull(to, 'compressed size shown');
        const bytes = (m) => parseFloat(m[1]) * (m[2] === 'MB' ? MB : 1024);
        expect(bytes(from)).to.be.greaterThan(2 * MB);
        expect(bytes(to)).to.be.lessThan(2 * MB);
      });
    });
  });

  it('shows a progress bar while the upload runs', () => {
    cy.window().then((win) => makeLargeImage(win, 'progress.png')).then((file) => {
      selectFor('panCopy', file);
    });
    cy.get('[data-testid="uploader-panCopy"] [role="progressbar"]').should('exist');
    cy.get('[data-testid="uploader-panCopy"]').contains('progress.png');
  });

  it('uploads a PDF with a PDF badge and filename, never compressed', () => {
    cy.window().then((win) => makeFile(win, 'pan.pdf', 'application/pdf', '%PDF-1.4 fake content')).then((file) => {
      selectFor('panCopy', file);
    });
    cy.get('[data-testid="uploader-panCopy"]').within(() => {
      cy.contains('pan.pdf');
      cy.contains('PDF');
      cy.get('img').should('not.exist');
      cy.contains('Compressed from').should('not.exist');
    });
  });

  it('rejects a text file with the accepted-formats message', () => {
    cy.window().then((win) => makeFile(win, 'notes.txt', 'text/plain', 'hello')).then((file) => {
      selectFor('panCopy', file);
    });
    cy.get('[data-testid="uploader-panCopy"]').within(() => {
      cy.get('[role="alert"]').contains('Only PDF, JPG, PNG files are allowed for PAN Card Copy.');
      cy.contains('notes.txt').should('not.exist');
    });
  });

  it('rejects an image for salary slips, which take PDF only', () => {
    cy.window().then((win) => makeSmallImage(win, 'slip.jpg')).then((file) => {
      selectFor('salarySlips', file);
    });
    cy.get('[data-testid="uploader-salarySlips"]').within(() => {
      cy.get('[role="alert"]').contains('Only PDF files are allowed for Salary Slips.');
    });
  });

  it('rejects a photo over the 2 MB photo limit', () => {
    cy.window().then((win) => makeLargeImage(win, 'huge-photo.png')).then((file) => {
      expect(file.contents.length).to.be.greaterThan(2 * MB);
      selectFor('photo', file);
    });
    cy.get('[data-testid="uploader-photo"]').within(() => {
      cy.get('[role="alert"]').contains('the limit for Photograph is 2.0 MB');
      // The error names the file, so check no file was stored instead.
      cy.contains('Not uploaded');
      cy.get('ul').should('not.exist');
    });
  });

  it('allows 3 files per type and rejects a fourth', () => {
    cy.window().then((win) =>
      Promise.all([
        makeSmallImage(win, 'one.jpg'),
        makeSmallImage(win, 'two.jpg'),
        makeSmallImage(win, 'three.jpg'),
        makeSmallImage(win, 'four.jpg'),
      ]),
    ).then(([one, two, three, four]) => {
      selectFor('photo', one);
      cy.contains('one.jpg');
      selectFor('photo', two);
      cy.contains('two.jpg');
      selectFor('photo', three);
      cy.contains('three.jpg');
      selectFor('photo', four);
    });
    cy.get('[data-testid="uploader-photo"]').within(() => {
      cy.get('[role="alert"]').contains('You can upload at most 3 files for Photograph.');
      cy.contains('four.jpg').should('not.exist');
    });
  });

  it('removes a file when Remove is clicked', () => {
    cy.window().then((win) => makeSmallImage(win, 'remove-me.jpg')).then((file) => {
      selectFor('photo', file);
    });
    cy.contains('remove-me.jpg');
    cy.get('[data-testid="uploader-photo"]').within(() => {
      cy.contains('button', 'Remove').click();
      cy.contains('remove-me.jpg').should('not.exist');
      cy.contains('Not uploaded');
    });
  });

  it('accepts a file dropped onto the dropzone', () => {
    cy.window().then((win) => makeSmallImage(win, 'dropped.jpg')).then((file) => {
      cy.get('[data-testid="uploader-photo-dropzone"]').selectFile(file, {
        action: 'drag-drop',
        force: true,
      });
    });
    cy.get('[data-testid="uploader-photo"]').contains('dropped.jpg');
  });
});
