export function EducationSection() {
  return (
    <div className="card">
      <div className="card-header">
        <h2>TIN, TAE y euríbor — lo justo para entender tu hipoteca</h2>
      </div>
      <div className="education-grid">
        <div className="education-item">
          <h3>TIN</h3>
          <p>
            El tipo de interés nominal. Es el porcentaje que se aplica sobre el capital pendiente
            para calcular los intereses de cada cuota. Es el dato que realmente se usa para
            calcular tu cuota mensual.
          </p>
        </div>
        <div className="education-item">
          <h3>TAE</h3>
          <p>
            Incorpora, además del TIN, algunos gastos y comisiones, lo que la hace útil para
            comparar ofertas entre bancos. No se utiliza para calcular la cuota mensual.
          </p>
        </div>
        <div className="education-item">
          <h3>Euríbor</h3>
          <p>
            Índice de referencia interbancario utilizado habitualmente en las hipotecas variables
            en España. Su evolución futura no puede conocerse con certeza.
          </p>
        </div>
        <div className="education-item">
          <h3>Diferencial</h3>
          <p>
            El porcentaje adicional que la entidad suma al euríbor para obtener el tipo aplicado:
            euríbor + diferencial = tipo aplicado.
          </p>
        </div>
      </div>
      <div className="callout neutral" style={{ marginTop: 14 }}>
        <span>
          <strong>TIN ≠ TAE.</strong> Usa el TIN para saber cuánto pagarás cada mes, y la TAE para
          comparar el coste global aproximado de distintas ofertas.
        </span>
      </div>
    </div>
  );
}
