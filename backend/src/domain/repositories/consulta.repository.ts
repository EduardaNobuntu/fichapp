import TenantConnection from "../entities/tenantConnection.model";
import { Sequelize } from "sequelize";

export default class ConsultaRepository { 
  tenantConnection: TenantConnection; 

  constructor(tenantConnection: TenantConnection) { 
    this.tenantConnection = tenantConnection; 
  } 

  async consultaLivroRazao( _dataInicial: string, _dataFinal: string): Promise<any[] | null> {
    if (this.tenantConnection.databaseType == 'mongodb') { 
      throw new Error("This method is not implemented yet"); 
    } else { 
      try { 

        const sql = ` 
SELECT 
    COUNT(*) AS total, 
    'checkOuts' AS tabela, 
    DATE("createdAt") AS data
FROM 
    public."checkOuts"
WHERE 
    DATE("createdAt") BETWEEN :dataInicial AND :dataFinal
GROUP BY 
    DATE("createdAt")
UNION ALL
SELECT 
    COUNT(*) AS total, 
    'checkIns' AS tabela, 
    DATE("createdAt") AS data
FROM 
    public."checkIns"
WHERE 
    DATE("createdAt") BETWEEN :dataInicial AND :dataFinal
GROUP BY 
    DATE("createdAt");
        `; 

        const sequelizeConnection = this.tenantConnection.connection as Sequelize;
        const [results, metadata] = await sequelizeConnection.query(sql, { 
          replacements: { // Irá substuir valores dos campos com ":<nomeDoCampo>"pelos valores desejados abaixo 
            dataInicial: _dataInicial,
            dataFinal: _dataFinal
          }, 
        }); 

        return results; 
    } catch (error) { 
        throw new Error("Erro ao obter os dados da busca ConsultaLivroRazao") 
      }  
    } 
  } 
}
