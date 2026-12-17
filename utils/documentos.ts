// Folha timbrada: data por extenso e linhas do cabeçalho. Funções puras, sem leitura de configuração.

const MESES = [
  'JANEIRO', 'FEVEREIRO', 'MARÇO', 'ABRIL', 'MAIO', 'JUNHO',
  'JULHO', 'AGOSTO', 'SETEMBRO', 'OUTUBRO', 'NOVEMBRO', 'DEZEMBRO',
];

// Data no formato do modelo: "CIDADE D DE MÊS AAAA" em maiúsculas. Sem cidade, só a data.
export function dataPorExtenso(iso: string, cidade: string): string {
  const [ano, mes, dia] = iso.split('-');
  const data = `${Number(dia)} DE ${MESES[Number(mes) - 1]} ${ano}`;
  const cidadeLimpa = cidade.trim().toUpperCase();
  return cidadeLimpa ? `${cidadeLimpa} ${data}` : data;
}

// Uma entrada por linha impressa do cabeçalho. Ignora linhas vazias e espaços nas pontas.
export function linhasDoCabecalho(texto: string): string[] {
  return texto
    .split('\n')
    .map((linha) => linha.trim())
    .filter((linha) => linha !== '');
}
