"""Genera exclusivamente documentos ficticios fuera del repositorio."""
from pathlib import Path
from reportlab.pdfgen import canvas
import sys
out = Path(sys.argv[1]).resolve() if len(sys.argv)>1 else Path(__file__).resolve().parents[1] / '.test-output'
out.mkdir(exist_ok=True)
base = ['ACTA FICTICIA DE PRUEBA', 'Piscina de 50 m', 'Sesión - 1 18/01/2026',
        'Prueba 1  Masc., 50m Libre  Absoluta', 'Resultados Final',
        '1. Ejemplo, FICTICIO D  S14  00  Club Delfines Siglo XXI   42.00  99']
for name, lines in [('acta-ficticia.pdf', base + [base[-1]]),
                    ('acta-corregida-ficticia.pdf', [s.replace('42.00', '41.00') for s in base]),
                    ('acta-sin-fecha-ficticia.pdf', [s for s in base if not s.startswith('Sesión')])]:
    doc = canvas.Canvas(str(out / name)); doc.setFont('Helvetica', 9)
    for i, line in enumerate(lines): doc.drawString(30, 800 - i * 18, line)
    doc.save()
(out / 'no-es-un-pdf.pdf').write_text('Documento ficticio sin formato PDF', encoding='utf-8')
print(out)
