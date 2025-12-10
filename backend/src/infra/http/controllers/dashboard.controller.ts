import { NextFunction, Request, Response } from "express";
import { NotFoundError } from "../../../errors/notFound.error";
import { ConsultaService } from '../../../domain/services/consulta.service';
import { chartUtil } from "../../../utils/chart.util";

export class DashboardController { 
  async vendas(req: Request, res: Response, next: NextFunction) { 
    try { 
      if (req.body.tenantConnection == undefined) {  
        throw new NotFoundError("Não foi definido tenant para uso."); 
      } 

      const consultaService: ConsultaService = new ConsultaService(req.body.tenantConnection);


      const dataInicial = req.query.dataInicial as string; 
dataInicial
      const dataFinal = req.query.dataFinal as string; 
dataFinal


      const queryData = await consultaService.consultaLivroRazao( dataInicial, dataFinal);

      let { type, name, value, series } = req.body; 

      let chartData = await chartUtil(queryData, type, name, value, series); 

      return res.status(200).send(chartData); 
    } catch (error) { 
      next(error); 
    } 
  } 
  async vendas2(req: Request, res: Response, next: NextFunction) { 
    try { 
      if (req.body.tenantConnection == undefined) {  
        throw new NotFoundError("Não foi definido tenant para uso."); 
      } 

      const consultaService: ConsultaService = new ConsultaService(req.body.tenantConnection);


      const dataInicial = req.query.dataInicial as string; 
dataInicial
      const dataFinal = req.query.dataFinal as string; 
dataFinal


      const queryData = await consultaService.consultaLivroRazao( dataInicial, dataFinal);

      let { type, name, value, series } = req.body; 

      let chartData = await chartUtil(queryData, type, name, value, series); 

      return res.status(200).send(chartData); 
    } catch (error) { 
      next(error); 
    } 
  } 
  async vendas3(req: Request, res: Response, next: NextFunction) { 
    try { 
      if (req.body.tenantConnection == undefined) {  
        throw new NotFoundError("Não foi definido tenant para uso."); 
      } 

      const consultaService: ConsultaService = new ConsultaService(req.body.tenantConnection);


      const dataInicial = req.query.dataInicial as string; 
dataInicial
      const dataFinal = req.query.dataFinal as string; 
dataFinal


      const queryData = await consultaService.consultaLivroRazao( dataInicial, dataFinal);

      let { type, name, value, series } = req.body; 

      let chartData = await chartUtil(queryData, type, name, value, series); 

      return res.status(200).send(chartData); 
    } catch (error) { 
      next(error); 
    } 
  } 
}
