const fs = require('fs');
const path = require('path');

const filePath = path.join(__dirname, '../src/data/large-test-data.json');

console.log(`Updating file: ${filePath}`);

try {
  if (fs.existsSync(filePath)) {
    const data = fs.readFileSync(filePath, 'utf8');
    let newData = data
      .replace(/"status": "not-started"/g, '"status": "defining"')
      .replace(/"status": "in-progress"/g, '"status": "inProgress"')
      .replace(/"status": "done"/g, '"status": "completed"')
      .replace(/"priority": "medium"/g, '"priority": "normal"');

    fs.writeFileSync(filePath, newData, 'utf8');
    console.log('Successfully updated large-test-data.json');
  } else {
    console.log('File not found, skipping.');
  }
} catch (err) {
  console.error('Error updating file:', err);
  process.exit(1);
}
