
import { Router, Application } from "express";
import multer from "multer";
import { GetDefaultTenantConnectionUseCase } from "../../../useCases/tenant/getDefaultTenantConnection.useCase";
import { ExcellController } from '../controllers/excell.controller';
const excellController = new ExcellController();

const router = Router();
const upload = multer();

// Rota para upload de Excel de itens
console.log('[excel.route] Registrando rota POST /api/excel/upload');
router.post('/upload', upload.single('file'), async (req, res) => {
  try {
    let tenantConnection = (req as any).tenantConnection;
    if (!tenantConnection) {
      const getDefaultTenantConnection = new GetDefaultTenantConnectionUseCase();
      tenantConnection = await getDefaultTenantConnection.execute();
      if (!tenantConnection) {
        return res.status(400).json({ error: "Tenant connection não encontrada e não foi possível obter o padrão." });
      }
    }
    if (!req.file) {
      return res.status(400).json({ error: "Arquivo não enviado." });
    }
    const formularioId = req.body.formularioId ? Number(req.body.formularioId) : undefined;
    const resultado = await excellController.importItemFromExcel(req.file.buffer, tenantConnection, formularioId);
    res.json(resultado);
  } catch (err) {
    console.error("Erro no upload/importação do Excel:", err);
    const errorMsg = (err && typeof err === 'object' && 'message' in err) ? (err as any).message : String(err);
    res.status(500).json({ error: errorMsg || "Erro interno ao importar Excel." });
  }
});
// Rota para upload de Excel de contatos
console.log('[excel.route] Registrando rota POST /api/excel/upload-contato');
router.post('/upload-contato', upload.single('file'), async (req, res) => {
  try {
    let tenantConnection = (req as any).tenantConnection;
    if (!tenantConnection) {
      const getDefaultTenantConnection = new GetDefaultTenantConnectionUseCase();
      tenantConnection = await getDefaultTenantConnection.execute();
      if (!tenantConnection) {
        return res.status(400).json({ error: "Tenant connection não encontrada e não foi possível obter o padrão." });
      }
    }
    if (!req.file) {
      return res.status(400).json({ error: "Arquivo não enviado." });
    }
    const resultado = await excellController.importContatoFromExcel(req.file.buffer, tenantConnection);
    // Se resultado.contatos existe, retorna só o array, senão retorna resultado (erros)
    if (resultado && Array.isArray(resultado.contatos)) {
      res.json(resultado.contatos);
    } else {
      res.json([]);
    }
  } catch (err) {
    console.error("Erro no upload/importação do Excel de contato:", err);
    const errorMsg = (err && typeof err === 'object' && 'message' in err) ? (err as any).message : String(err);
    res.status(500).json({ error: errorMsg || "Erro interno ao importar Excel de contato." });
  }
});

// Rota para upload de registros
console.log('[excel.route] Registrando rota POST /api/excel/upload-records');
router.post('/upload-records', upload.single('file'), async (req, res) => {
  try {
    let tenantConnection = (req as any).tenantConnection;
    if (!tenantConnection) {
      const getDefaultTenantConnection = new GetDefaultTenantConnectionUseCase();
      tenantConnection = await getDefaultTenantConnection.execute();
      if (!tenantConnection) {
        return res.status(400).json({ error: "Tenant connection não encontrada e não foi possível obter o padrão." });
      }
    }
    if (!req.file) {
      return res.status(400).json({ error: "Arquivo não enviado." });
    }
  const formId = req.body.formId || req.body.formulario;
  const resultado = await excellController.importRecordsFromExcel(req.file.buffer, tenantConnection, formId);
    res.json(resultado);
  } catch (err) {
    console.error("Erro no upload/importação do Excel de registros:", err);
    const errorMsg = (err && typeof err === 'object' && 'message' in err) ? (err as any).message : String(err);
    res.status(500).json({ error: errorMsg || "Erro interno ao importar Excel de registros." });
  }
});



// Exporta função padrão para registrar as rotas no app principal
export default function excelRoutes(app: Application) {
  app.use('/excel', router);
}
