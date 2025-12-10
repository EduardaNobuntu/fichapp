import { Application } from 'express';
import userRoutes from './user.route';
import tenantRoutes from './tenant.route';
import roleRoutes from './role.route';
import databaseCredentialRoutes from './databaseCredential.route';
import databasePermissionRoutes from './databasePermission.route';
import tenantDirectoryRoutes from './tenantDirectory.route'
import applicationRoutes from './application.route';
import fileRoutes from './file.route';
import fieldFileRoutes from './fieldFile.route';
import authenticationRoutes from './authentication.route';
import dashboardRoutes from './dashboard.route'; 
import consultaRoutes from "./consulta.route"; 
import menuRoutes from "./menu.route";  
import formularioRoutes from "./formulario.route"; 
import itemRoutes from "./item.route"; 
import alternativaRoutes from "./alternativa.route"; 
import sessaoRoutes from "./sessao.route"; 
import registroDoFormularioRoutes from "./registroDoFormulario.route"; 
import transmissaoRoutes from "./transmissao.route"; 
import contatoRoutes from "./contato.route"; 
import excelRoutes from "./excell.route";
import stripoRoutes from "./stripo.route";
/** 
 * Define as rotas da aplicação 
 * @param app Instância do aplicação Express 
 */ 
export function setRoutes(app: Application) { 

  roleRoutes(app); 
  userRoutes(app); 
    databaseCredentialRoutes(app); (app); 
  tenantRoutes(app); 
  databasePermissionRoutes(app); 
  tenantDirectoryRoutes(app);
  applicationRoutes(app); 
  consultaRoutes(app); 
  fileRoutes(app); 
  fieldFileRoutes(app); 
  authenticationRoutes(app); 
  dashboardRoutes(app); 
  menuRoutes(app); 

  formularioRoutes(app); 

  itemRoutes(app); 

  alternativaRoutes(app); 

  sessaoRoutes(app); 

  registroDoFormularioRoutes(app); 

  transmissaoRoutes(app); 

  contatoRoutes(app); 

    excelRoutes(app);
    stripoRoutes(app);

}
