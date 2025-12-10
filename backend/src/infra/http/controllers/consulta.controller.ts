import { NextFunction, Request, Response } from "express";
import { NotFoundError } from "../../../errors/notFound.error";
import { ConsultaService } from "../../../domain/services/consulta.service";

export class ConsultaController { 
  async consultaLivroRazao(req: Request, res: Response, next: NextFunction) { 
    try { 
      if (req.body.tenantConnection == undefined) {  
        throw new NotFoundError("Não foi definido tenant para uso."); 
      } 

      const consultaService: ConsultaService = new ConsultaService(req.body.tenantConnection);


      const dataInicial = new Date(req.query.dataInicial as string).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' }).split('/').reverse().join('-'); 
      const dataFinal = new Date(req.query.dataFinal as string).toLocaleDateString('pt-BR', { timeZone: 'America/Sao_Paulo' }).split('/').reverse().join('-'); 

      const consultaLivroRazao = await consultaService.consultaLivroRazao( dataInicial, dataFinal);

      return res.status(200).send(consultaLivroRazao); 
    } catch (error) { 
      next(error); 
    } 
  } 
}
