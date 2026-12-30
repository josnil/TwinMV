const fs=require('fs')
fs.writeFileSync('build/twin.js',['storage','send','receive','effects','party','growth','panel','nativeUI','special17','atlas','cover','modern','bonus20'].map(k=>fs.readFileSync(k+'.js','utf8').replace(/^\uFEFF/,'')).join('\n;\n'))
