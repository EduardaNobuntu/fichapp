import TenantConnection from '../../../domain/entities/tenantConnection.model';
import { GetDefaultTenantConnectionUseCase } from '../../../useCases/tenant/getDefaultTenantConnection.useCase';
import multer from "multer";
import { Router, Request, Response } from "express";

export class ExcellController {
  // Exemplo de exportação de arquivo usando pasta temporária do sistema
  async exportToTempFile(buffer: Buffer, fileName: string): Promise<string> {
    const os = await import('os');
    const path = await import('path');
    const fs = await import('fs');
    const tempDir = os.tmpdir();
    const filePath = path.join(tempDir, fileName);
    fs.writeFileSync(filePath, buffer);
    return filePath;
  }

async importItemFromExcel(fileBuffer: Buffer, tenantConnection: TenantConnection, formularioId?: number) {
  try {
    const xlsx = require('xlsx');
    const workbook = xlsx.read(fileBuffer, { type: 'buffer' });
    const sheetName = workbook.SheetNames[0];
    const sheet = workbook.Sheets[sheetName];

    // Lê todas as linhas da planilha (inclusive vazias)
    let rows = xlsx.utils.sheet_to_json(sheet, { defval: '' });

    console.log('Total de linhas lidas (incluindo vazias):', rows.length);

    // 🔹 Filtra apenas as linhas que têm algum valor não vazio
    rows = rows.filter((row: ArrayLike<unknown> | { [s: string]: unknown; }) =>
      Object.values(row).some(v => v !== null && v !== undefined && v !== '')
    );

    console.log('Total de linhas após filtro (válidas):', rows.length);

    const tiposPermitidos = [
      'Alternativa', 'Texto', 'Numero', 'MultiplaEscolha', 'Data', 'Foto', 'Imagem',
      'CapturaVideo', 'Arquivo', 'Video', 'Localização', 'CapturaLocalizacao'
    ];

    let currentPergunta: any = null;
    let erros: any[] = [];
    let itensArray: any[] = [];

    for (let i = 0; i < rows.length; i++) {
      const row = rows[i];
      const tipoRegistro = (row['tiporegistro'] || '').trim();

      if (tipoRegistro === 'Pergunta') {
        // Se já havia uma pergunta em andamento, adiciona antes de começar a nova
        if (currentPergunta) {
          itensArray.push(currentPergunta);
        }

        currentPergunta = {
          codigo: row['codigo'],
          descricao: row['descricao'],
          tipoPergunta: row['tipoPergunta'],
          obrigatoria: (typeof row['obrigatório'] === 'string'
            ? row['obrigatório'].toUpperCase() === 'VERDADEIRO'
            : !!row['obrigatório']),
          outro: (typeof row['outro'] === 'string'
            ? row['outro'].toUpperCase() === 'VERDADEIRO'
            : !!row['outro']),
          alternativa: [] as any[],
          tituloSessao: row['sessao'],
          Formulario: formularioId
        };

        let erroValidacao = null;
        const camposFaltando = [];

        if (!row['codigo']) camposFaltando.push('codigo');
        if (!row['descricao']) camposFaltando.push('descricao');
        if (!row['tipoPergunta']) camposFaltando.push('tipoPergunta');

        const obrigatorioValido = typeof currentPergunta.obrigatoria === 'boolean';
        const outroValido = typeof currentPergunta.outro === 'boolean';

        if (camposFaltando.length > 0) {
          erroValidacao = `Campos obrigatórios faltando em Pergunta: ${camposFaltando.join(', ')}`;
        } else if (!tiposPermitidos.includes(row['tipoPergunta'])) {
          erroValidacao = `Tipo de pergunta inválido: ${row['tipoPergunta']}`;
        } else if (!obrigatorioValido) {
          erroValidacao = 'Campo obrigatório deve ser booleano (true ou false) após conversão';
        } else if (!outroValido) {
          erroValidacao = 'Campo outro deve ser booleano (true ou false) após conversão';
        }

        if (erroValidacao) {
          erros.push({
            linha: i + 2,
            erro: erroValidacao,
            registro: row
          });
          continue;
        }

      } else if (tipoRegistro === 'Alternativa') {
        if (!currentPergunta) {
          erros.push({
            linha: i + 2,
            erro: 'Alternativa sem pergunta associada',
            registro: row
          });
          continue;
        }

        const camposFaltando = [];
        if (!row['codigo']) camposFaltando.push('codigo');
        if (!row['descricao']) camposFaltando.push('descricao');

        if (camposFaltando.length > 0) {
          erros.push({
            linha: i + 2,
            erro: `Campos obrigatórios faltando em Alternativa: ${camposFaltando.join(', ')}`,
            registro: row
          });
          continue;
        }

        (currentPergunta.alternativa as any[]).push({
          codigoAlternativa: row['codigo'],
          descricaoAlternativa: row['descricao']
        });

      } else {
        // Se o tipo não é Pergunta nem Alternativa, é inválido
        erros.push({
          linha: i + 2,
          erro: `Tipo de registro inválido: ${tipoRegistro}`,
          registro: row
        });
        console.log(`[DEBUG] Tipo de registro inválido na linha ${i + 2}:`, tipoRegistro);
        currentPergunta = null;
      }
    }

    // Adiciona a última pergunta processada, se houver
    if (currentPergunta) {
      itensArray.push(currentPergunta);
    }

    console.log('[DEBUG] Array de itens montado para retorno:', JSON.stringify(itensArray, null, 2));

    // Retorna todos os itens válidos e erros encontrados
    return { itens: itensArray, erros };

  } catch (err) {
    console.error('ERRO GERAL NO importItemFromExcel:', err);
    throw err;
  }
}


  async importContatoFromExcel(fileBuffer: Buffer, tenantConnection: TenantConnection) {
    try {
      const xlsx = require('xlsx');
      const ContatoRepository = (await import('../../../domain/repositories/contato.repository')).default;
      console.log('Iniciando importação de contatos do Excel...');
      if (tenantConnection.models) {
        console.log('Modelos disponíveis:', Array.from(tenantConnection.models.keys()));
        console.log('Modelo Contato:', tenantConnection.models.get('Contato'));
      } else {
        console.log('tenantConnection.models está undefined!');
      }
      const workbook = xlsx.read(fileBuffer, { type: 'buffer' });
      console.log('Planilhas encontradas:', workbook.SheetNames);
      const sheetName = workbook.SheetNames[0];
      const sheet = workbook.Sheets[sheetName];
      const rows = xlsx.utils.sheet_to_json(sheet, { defval: '' });
      console.log('Total de linhas lidas:', rows.length);
      let erros: any[] = [];
      let contatosArray: any[] = [];
      for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        let erroValidacao = null;
        if (!row['nome'] || !row['email'] || !row['telefone']) {
          erroValidacao = 'Campos obrigatórios faltando em Contato';
        }
        if (erroValidacao) {
          console.log('Contato inválido (JSON):', JSON.stringify(row, null, 2), '| Erro:', erroValidacao);
          erros.push({ linha: i + 2, erro: erroValidacao });
          continue;
        }
        // Só monta o array, não salva
        contatosArray.push({
          nome: row['nome'],
          email: row['email'],
          telefone: row['telefone']
        });
      }
      return { contatos: contatosArray, erros };
    } catch (err) {
      console.error('ERRO GERAL NO importContatoFromExcel:', err);
      throw err;
    }
  }

  async importRecordsFromExcel(fileBuffer: Buffer, tenantConnection: any, formId?: any) {
    try {
      const xlsx = require('xlsx');
      const RegistroDoFormularioRepository = (await import('../../../domain/repositories/registroDoFormulario.repository')).default;
      console.log('Iniciando importação de registros do Excel...');
      if (tenantConnection.models) {
        console.log('Modelos disponíveis:', Array.from(tenantConnection.models.keys()));
        console.log('Modelo RegistroDoFormulario:', tenantConnection.models.get('RegistroDoFormulario'));
      } else {
        console.log('tenantConnection.models está undefined!');
      }
      const workbook = xlsx.read(fileBuffer, { type: 'buffer' });
      console.log('Planilhas encontradas:', workbook.SheetNames);
      const sheetName = workbook.SheetNames[0];
      const sheet = workbook.Sheets[sheetName];
      const rows = xlsx.utils.sheet_to_json(sheet, { defval: '' });
      console.log('Total de linhas lidas:', rows.length);
      const registroRepo = new RegistroDoFormularioRepository(tenantConnection);
      // Debug: Confirma modelo e adapter
      if (tenantConnection.models) {
        const model = tenantConnection.models.get('RegistroDoFormulario') || tenantConnection.models.get('registrosDoFormulario');
        console.log('[DEBUG] Model usado pelo adapter:', model?.name || model?.tableName || model);
        if (!model) {
          console.error('[DEBUG] Modelo RegistroDoFormulario/registrosDoFormulario não encontrado no tenantConnection.models');
        }
      }
      let importados = 0;
      let erros: any[] = [];
      let registrosCriados: any[] = [];

      for (let i = 0; i < rows.length; i++) {
        const row = rows[i];
        let erroValidacao = null;
        // Campos obrigatórios: itemDoFormulario, detalhesDoRegistro
        if (!row['itemDoFormulario'] || !row['detalhesDoRegistro']) {
          erroValidacao = 'Campos obrigatórios faltando em RegistroDoFormulario';
        }
        if (erroValidacao) {
          console.log('Registro inválido (JSON):', JSON.stringify(row, null, 2), '| Erro:', erroValidacao);
          erros.push({ linha: i + 2, erro: erroValidacao });
          continue;
        }
        try {
          console.log('Registro salvo (JSON):', JSON.stringify(row, null, 2));
          const registroData = {
            itemDoFormulario: row['itemDoFormulario'],
            detalhesDoRegistro: row['detalhesDoRegistro'],
            dataDeRegistro: new Date(), 
            registroByLink: row['registroByLink'],
            formulario: formId,
            usuario: row['usuario']
          };
          console.log('[DEBUG] Dados enviados ao create:', registroData);
          const registroSalvo = await registroRepo.create(registroData);
          console.log('[DEBUG] Resultado do create no banco:', registroSalvo);
          if (!registroSalvo || !registroSalvo.id) {
            console.error('[DEBUG] Registro não foi salvo corretamente:', registroSalvo);
          }
          registrosCriados.push(registroSalvo);
          importados++;
        } catch (e) {
          const msg = e instanceof Error ? e.message : String(e);
          console.error('[DEBUG] Erro ao salvar registro:', msg);
          erros.push({ linha: i + 2, erro: 'Erro ao salvar registro: ' + msg });
        }
      }
      return { importados, erros, registros: registrosCriados };
    } catch (err) {
      console.error('ERRO GERAL NO importContatoFromExcel:', err);
      throw err;
    }
    // Remove stray closing brace
  }
}
