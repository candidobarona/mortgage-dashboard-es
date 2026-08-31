# Simulador de Hipotecas España 🏠

Simulador y calculadora hipotecaria visual para el mercado español: hipotecas a **tipo fijo,
variable y mixto**, con los sistemas de amortización **francés** (cuota constante) y **alemán**
(capital constante), amortización anticipada, costes adicionales, comparación de escenarios y
exportación a CSV.

Todo el cálculo se ejecuta **en el navegador**. No hay backend, no se envían datos a ningún
servidor, y la última simulación se guarda automáticamente en `localStorage` de tu propio
dispositivo.

> ⚠️ **Esta herramienta ofrece simulaciones orientativas y no constituye asesoramiento
> financiero.** Ver [Disclaimer](#disclaimer) y [Limitaciones](#limitaciones).

---

## Qué hace la aplicación

- Calcula la **cuota mensual**, los **intereses totales**, el **capital pendiente** y el
  **cuadro de amortización completo** de una hipoteca.
- Soporta hipotecas **fijas**, **variables** (euríbor + diferencial, con revisión semestral o
  anual) y **mixtas** (tramo fijo + tramo variable), con una línea de tiempo visual para estas
  últimas.
- Permite simular distintos **escenarios de evolución del euríbor** (optimista, central,
  pesimista o personalizado año a año) — dejando claro en todo momento que son simulaciones, no
  predicciones.
- Compara el sistema de amortización **francés** (cuota constante) frente al **alemán** (cuota
  decreciente, capital constante).
- Muestra un **gráfico de evolución** del préstamo (capital pendiente, capital e intereses
  acumulados) y un **gráfico de composición de la cuota** año a año.
- Incluye una **tabla de amortización** completa, con vista mensual y anual, orden, búsqueda y
  exportación a CSV.
- Permite simular el efecto de una **amortización anticipada** (reduciendo cuota o plazo) y
  compararlo con el escenario sin amortizar.
- Permite añadir **costes adicionales** (comisión de apertura, tasación, seguros, productos
  vinculados) para estimar el coste real de la operación, por separado del coste del préstamo.
- Permite **guardar y comparar varios escenarios** de hipoteca a la vez.
- Guarda la simulación en `localStorage` y permite **compartirla por URL** (los parámetros van
  codificados en la propia URL, sin backend).
- Interfaz completamente en **español de España**, con formato de moneda y fechas locales.

## Tecnologías utilizadas

| Categoría          | Elección                                   | Motivo |
|---------------------|---------------------------------------------|--------|
| Framework           | React 18 + TypeScript                        | Tipado fuerte para la lógica financiera, ecosistema maduro |
| Build tool          | Vite 5                                       | Arranque instantáneo, build de producción rápido y ligero |
| Gráficos            | Recharts                                     | Librería madura, declarativa y razonablemente ligera; se carga con *code‑splitting* para no penalizar la carga inicial |
| Estilos             | CSS moderno (variables CSS, sin framework)   | Bundle mínimo, control total del diseño, sin dependencias de terceros |
| Tests               | Vitest                                       | Integración nativa con Vite, rápido, sintaxis compatible con Jest |
| Persistencia        | `localStorage` del navegador                 | Sin backend, sin cuentas, sin cookies de terceros |

No se usa ningún framework de CSS (Tailwind, Bootstrap…) ni librerías de fechas/formato: se usa
`Intl` nativo del navegador para moneda, número y fecha en español.

## Cómo instalarla

Requisitos: [Node.js](https://nodejs.org) 18 o superior y npm.

```bash
git clone <url-de-tu-repositorio>
cd mortgage-dashboard-es
npm install
```

## Cómo ejecutarla localmente

```bash
npm run dev
```

Abre la URL que indique la terminal (normalmente `http://localhost:5173`).

## Cómo hacer el build

```bash
npm run build
```

Esto genera la carpeta `dist/` con los archivos estáticos listos para desplegar. Puedes
previsualizar ese build localmente con:

```bash
npm run preview
```

## Cómo ejecutar los tests

El motor de cálculo financiero tiene una batería de tests unitarios:

```bash
npm test
```

## Cómo desplegarla

La aplicación es un sitio **100% estático** (HTML + JS + CSS), así que puede desplegarse en
cualquier hosting estático.

### GitHub Pages

El repositorio incluye un workflow (`.github/workflows/deploy.yml`) que compila y publica
automáticamente en GitHub Pages en cada push a `main`:

1. En GitHub, ve a **Settings → Pages** y selecciona **Source: GitHub Actions**.
2. Haz push a `main`. El workflow instalará dependencias, ejecutará los tests, compilará y
   publicará el contenido de `dist/`.

Si prefieres desplegar manualmente sin Actions, compila con `npm run build` y publica el
contenido de `dist/` en la rama `gh-pages` con cualquier herramienta (por ejemplo
[`gh-pages`](https://www.npmjs.com/package/gh-pages)).

### Vercel

1. Importa el repositorio en [vercel.com](https://vercel.com).
2. Vercel detecta automáticamente Vite (`vercel.json` incluido). Build command: `npm run build`,
   output directory: `dist`.

### Netlify

1. Importa el repositorio en [netlify.com](https://netlify.com).
2. Usa la configuración incluida en `netlify.toml` (`npm run build`, publica `dist/`).

## Explicación de los cálculos financieros

Toda la lógica vive en `src/engine/mortgageCalculator.ts`, separada por completo de los
componentes visuales, para poder testearla de forma aislada (`src/engine/mortgageCalculator.test.ts`).

### Sistema francés (cuota constante)

Es el sistema más habitual en el mercado hipotecario español. La cuota mensual se calcula con la
fórmula de anualidad:

```
M = P × [ r(1+r)ⁿ ] / [ (1+r)ⁿ − 1 ]
```

donde `P` es el capital pendiente, `r` es el tipo de interés periódico (TIN anual / 12) y `n` el
número de cuotas pendientes. Cada mes:

```
Intereses = Capital pendiente × tipo periódico
Capital amortizado = Cuota − Intereses
Nuevo saldo = Saldo anterior − Capital amortizado
```

En una hipoteca a **tipo fijo**, la cuota se calcula una sola vez, al inicio, y se mantiene
constante durante toda la vida del préstamo (salvo amortizaciones anticipadas).

En una hipoteca **variable o mixta**, la cuota se **recalcula (reamortiza)** cada vez que hay una
revisión de tipo — igual que hacen las entidades españolas en la práctica: se toma el capital
pendiente y el plazo restante en ese momento, y se aplica la fórmula de anualidad con el nuevo
tipo.

### Sistema alemán (capital constante)

La cuota de amortización de capital es constante durante toda la vida del préstamo
(`capital total / número de cuotas`). Los intereses se calculan sobre el saldo pendiente, que
decrece de forma lineal, por lo que **los intereses —y por tanto la cuota total— son
decrecientes** mes a mes. Es un sistema legítimo y matemáticamente sencillo, pero mucho menos
habitual en el mercado hipotecario español (donde domina el sistema francés); se incluye porque
es uno de los dos sistemas de amortización clásicos y permite comparar visualmente cómo cambia el
perfil de pagos frente al francés.

> **Nota sobre otros sistemas:** existen otros métodos matemáticos de amortización (por ejemplo,
> el sistema americano, en el que solo se pagan intereses y el capital se devuelve íntegro al
> final). No se ha incluido en esta herramienta por no ser un producto de uso habitual en
> hipotecas de particulares en España — no porque no exista o no sea "legal": la legalidad de un
> sistema de amortización depende de que esté pactado con claridad en el contrato, no del método
> en sí. Si necesitas simular un caso así, ábrelo como incidencia o contribuye con un PR.

### Tipo de interés: TIN vs. TAE

- El **TIN** (tipo de interés nominal) es el que se usa para calcular los intereses de cada
  cuota, tal y como se ha descrito arriba.
- La **TAE** incorpora ciertos gastos y comisiones y sirve para comparar ofertas entre bancos,
  pero **no se utiliza en ningún cálculo de esta herramienta**: es un dato puramente informativo
  que el usuario puede introducir si lo desea.

### Hipoteca variable

```
Tipo aplicado = Euríbor + Diferencial
```

El euríbor de referencia se toma del escenario elegido en cada revisión (semestral o anual). Los
escenarios predefinidos (optimista/central/pesimista) aplican una variación lineal simple de
±0,15 puntos porcentuales por año sobre el euríbor actual introducido por el usuario, con un
suelo del 0% y un techo del 6% para evitar resultados extremos. El escenario "personalizado"
permite introducir manualmente el euríbor estimado para cada año de la hipoteca.

**Estos escenarios son simulaciones matemáticas simples, no predicciones económicas.** Nadie
puede saber con certeza cómo evolucionará el euríbor.

### Hipoteca mixta

Combina un primer tramo a **tipo fijo** (duración y TIN configurables) seguido de un tramo a
**tipo variable** (euríbor + diferencial, con su propio escenario de evolución). La aplicación
muestra siempre una línea de tiempo visual con ambas fases y una advertencia explícita de que la
cuota del tramo variable es una simulación.

### Amortización anticipada

Se pueden simular dos modalidades:

- **Reducir plazo**: la cuota (o la cuota de capital, en el sistema alemán) no cambia; al bajar
  el saldo pendiente, el préstamo termina antes de lo previsto.
- **Reducir cuota**: se recalcula la cuota (o la cuota de capital) con el nuevo saldo y el mismo
  plazo restante, por lo que la cuota baja pero la fecha de fin no cambia.

La aplicación compara siempre el escenario con amortización frente al mismo escenario sin ella,
para mostrar los intereses y el tiempo ahorrados.

### Redondeo y precisión

Los cálculos internos se realizan con la máxima precisión disponible en JavaScript (`number`,
IEEE‑754 de doble precisión) y **solo se redondean a céntimos para la presentación**. El saldo
pendiente se mantiene sin redondear entre cuotas para no arrastrar errores de redondeo a lo largo
de cientos de pagos, y la última cuota del préstamo se ajusta para que el saldo final quede
exactamente en 0 €. Esto se comprueba explícitamente en los tests para hipotecas de hasta 40 años
(480 cuotas).

## Limitaciones

- Los escenarios de euríbor son **simulaciones simplificadas**, no predicciones ni datos de
  mercado en tiempo real.
- No se contemplan bonificaciones por vinculación (descuentos de diferencial por nómina, seguros,
  etc. contratados con la entidad) más allá de lo que el usuario introduzca manualmente en
  "Costes adicionales".
- No se calculan impuestos (AJD, IVA en obra nueva, etc.) ni gastos notariales/registrales de
  forma automática, porque dependen de la comunidad autónoma y de la operación concreta; el
  usuario puede añadirlos manualmente en "Otros costes iniciales".
- La comisión por amortización anticipada (cuando la ley permite cobrarla) no se calcula
  automáticamente.
- El escenario de "coste total con gastos" es una aproximación lineal (gastos anuales × años),
  no un descuento financiero.
- Esta herramienta no ha sido revisada por un asesor financiero ni una entidad bancaria; es un
  proyecto de software independiente.

## Arquitectura del código

```
src/
  engine/
    mortgageCalculator.ts       # Lógica financiera pura (sin React)
    mortgageCalculator.test.ts  # Tests del motor financiero
  types/
    mortgage.ts                 # Tipos e interfaces del dominio
  utils/
    format.ts                   # Formato de moneda, número y fecha en es-ES
    storage.ts                  # Persistencia en localStorage
    url.ts                      # Codificación/decodificación de la URL para compartir
    csv.ts                      # Exportación a CSV
    scenario.ts                 # Helpers de escenarios comparativos
  components/
    MortgageForm.tsx            # Panel de inputs (importe, plazo, tipo, sistema)
    MixedTimeline.tsx           # Línea de tiempo visual de la hipoteca mixta
    EuriborScenarioPicker.tsx   # Selector de escenario de euríbor
    ResultsCards.tsx            # Tarjetas KPI
    BalanceChart.tsx            # Gráfico de evolución del préstamo
    PaymentCompositionChart.tsx # Gráfico de composición de la cuota
    AmortizationTable.tsx       # Tabla de amortización mensual/anual
    ExtraCosts.tsx              # Costes adicionales
    EarlyRepaymentPanel.tsx     # Amortización anticipada
    ComparisonPanel.tsx         # Comparación de escenarios
    EducationSection.tsx        # Explicación TIN/TAE/euríbor
    SensitivityNote.tsx         # Nota de sensibilidad al euríbor
    Disclaimer.tsx               # Aviso legal
    InfoTip.tsx                 # Tooltip accesible reutilizable
  App.tsx                        # Composición de la pantalla y estado de la app
  main.tsx                       # Punto de entrada de React
```

La lógica financiera **no depende de React** en ningún momento: recibe un `MortgageInput` (objeto
plano) y devuelve un `MortgageResult` (objeto plano), lo que permite testearla de forma aislada y
reutilizarla fuera del navegador si fuera necesario.

## Rendimiento

- El motor financiero calcula un préstamo a 40 años (480 cuotas) en menos de un milisegundo.
- Los cálculos se memorizan con `useMemo` en función de los inputs, para no recalcular en cada
  render.
- Los componentes que dependen de Recharts se cargan con `React.lazy` (code‑splitting), para que
  el formulario y el motor de cálculo sean interactivos antes de que se descargue la librería de
  gráficos.
- No se usan librerías de utilidades genéricas (lodash, moment/dayjs…) para tareas que ya resuelve
  el propio lenguaje o el `Intl` nativo del navegador.

## Accesibilidad

- HTML semántico (`header`, `main`, `section`, `footer`, tablas con `<thead>`/`<tfoot>`).
- Enlace "Ir al contenido principal" para navegación por teclado.
- Etiquetas (`label`) asociadas a todos los campos de formulario.
- Botones de tipo tab/radio con `aria-pressed`/`aria-checked` y `role` adecuados.
- Gráficos con `role="img"` y `aria-label` descriptivo del contenido para lectores de pantalla.
- Contraste de color revisado sobre el fondo claro de la aplicación.
- Estados de foco visibles (`:focus-visible`) en toda la interfaz.
- Se respeta `prefers-reduced-motion`.

## Disclaimer

Esta herramienta proporciona simulaciones orientativas y **no constituye asesoramiento
financiero**. Los resultados reales pueden variar según las condiciones de la entidad financiera,
la evolución de los tipos de interés, comisiones, gastos y características específicas del
préstamo. Antes de tomar una decisión, consulta la Ficha Europea de Información Normalizada
(FEIN) de tu oferta concreta y, si lo necesitas, a un profesional cualificado.

## Licencia

MIT. Úsalo, modifícalo y despliega tu propia versión libremente.
