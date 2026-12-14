from pathlib import Path as P
import base64,json,sys
s=P('template.html').read_text().replace('__CLOUD__',P('cloud.js').read_text()).replace('__COVERS__',P('covers.js').read_text())
for key,f in [('LIB','pdf-lib/dist/pdf-lib.min.js'),('PDF','pdfjs-dist/build/pdf.min.js'),('WORKER','pdfjs-dist/build/pdf.worker.min.js')]:
 s=s.replace('__'+key+'__',P('node_modules/'+f).read_text().replace('</script','<\\/script').replace('<!--','<\\!--'))
for key,f in [('LOGO','logo.jpg'),('COVER','cover.jpg'),('MAP','map.jpg'),('GARDEN','garden.jpg'),('BUSINESS','business.jpg')]:
 s=s.replace('__'+key+'__',base64.b64encode(P(f).read_bytes()).decode() if P(f).exists() else ''.join(P(f+'.b64').read_text().split()) if P(f+'.b64').exists() else '')
s+='\n<!-- '+P('node_modules/pdf-lib/LICENSE.md').read_text()+'\n'+P('node_modules/pdfjs-dist/LICENSE').read_text()+' -->'
P('index.html').write_text(s)
