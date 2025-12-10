import ConsultaRepository from "../repositories/consulta.repository";
import TenantConnection from "../entities/tenantConnection.model";

export class ConsultaService{ 
  consultaRepository: ConsultaRepository; 
  tenantConnection: TenantConnection;  

  constructor(tenantConnection: TenantConnection) {   
    var repository : ConsultaRepository = new ConsultaRepository(tenantConnection);   
    this.tenantConnection = tenantConnection;  
    this.consultaRepository = repository;  
  } 

  async consultaLivroRazao( _dataInicial: string, _dataFinal: string): Promise<any> { 
    try { 
      return await this.consultaRepository.consultaLivroRazao( _dataInicial, _dataFinal)
    } catch (error) { 
      throw error; 
    } 
  } 
}
