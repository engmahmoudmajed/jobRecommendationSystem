const pdf = require('pdf-parse');
console.log('Type:', typeof pdf);
console.log('Is function:', typeof pdf === 'function');
console.log('Keys:', Object.keys(pdf));
console.log('Has default:', 'default' in pdf);
if (pdf.default) {
    console.log('Default type:', typeof pdf.default);
}