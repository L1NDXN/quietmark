// Offline check. Reads candidate files as data only. Проверяемый код не запускается.
'use strict';
const {readFileSync} = require('node:fs');
const {createHash} = require('node:crypto');
const {join} = require('node:path');
const id = 'QM-30A01D56-2E67-430D';
const hashes = new Map(readFileSync(join(__dirname,'SHA256SUMS'),'utf8')
    .trim().split(/\r?\n/).map(line=>line.split('  ')));
const files = process.argv.slice(2);
if (!files.length) files.push(...Array.from(hashes.values(),name=>join(__dirname,name)));
for (const file of files) {
    try {
        const bytes = readFileSync(file);
        const exact = hashes.get(createHash('sha256').update(bytes).digest('hex'));
        const marked = bytes.includes(id);
        const result = exact ? 'Exact match / Точная копия: '+exact :
            marked ? 'Project ID present, different bytes / Метка есть, содержимое отличается' :
            'No match / Совпадений нет';
        console.log(JSON.stringify(file),result);
        if (!exact && !process.exitCode) process.exitCode=1;
    } catch (error) {
        console.error(JSON.stringify(file),error.code);
        process.exitCode=2;
    }
}
