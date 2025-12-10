#!/bin/bash
output=$(./verificaMapa.sh)
# Conte o número de linhas na saída
line_count=$(echo "$output" | wc -l)
# Verifique se o número de linhas é maior que 3
if [ "$line_count" -gt 1 ]; then
    echo "====================================================================" 
    echo "Conteúdo do mapa:" 
    echo "$output" 
    echo "====================================================================" 
    echo "Pressione qualquer tecla para sair..." 
    read -n 1 -s   
    exit 1 
else
    echo "Mapa correto, continuando a geração." 
fi
cd ..
rm -rf frontend
rm -rf backend
git clone https://github.com/nobuntu-br/frontend
git clone https://github.com/nobuntu-br/backend
cd backend
npm i
find . -type d -name ".git" -exec rm -rf {} +
cd ..
cd frontend
find . -type d -name ".git" -exec rm -rf {} + 
ng add @angular/material
npm install bootstrap@4.1.3 jquery@3.3.1 popper.js@1.14.3 --save 
cd src/app
mkdir modules
mkdir consultas
cd ../../..
mkdir frontend/src/environments
mkdir frontend/src/assets/dicionario
mkdir frontend/src/assets/dicionario/consulta
mkdir frontend/src/assets/dicionario/dashboard
mkdir frontend/src/assets/dicionario/menu
cd frontend
npm install
cd ..
cd frontend/src/app/modules/
ng g m formulario --routing
cd formulario
ng g c FormularioForm
ng g c ListFormulario
mkdir shared
cd ..
ng g m item --routing
cd item
ng g c ItemForm
ng g c ListItem
mkdir shared
cd ..
ng g m alternativa --routing
cd alternativa
ng g c AlternativaForm
ng g c ListAlternativa
mkdir shared
cd ..
ng g m sessao --routing
cd sessao
ng g c SessaoForm
ng g c ListSessao
mkdir shared
cd ..
ng g m registroDoFormulario --routing
cd registro-do-formulario
ng g c RegistroDoFormularioForm
ng g c ListRegistroDoFormulario
mkdir shared
cd ..
ng g m transmissao --routing
cd transmissao
ng g c TransmissaoForm
ng g c ListTransmissao
mkdir shared
cd ..
ng g m contato --routing
cd contato
ng g c ContatoForm
ng g c ListContato
mkdir shared
cd ..
cd ..
cd consultas
ng g m consultaLivroRazao --routing
cd consulta-livro-razao
ng g c ConsultaLivroRazao
cd ..
cd ../..
cd ../..
mi g app mean indexSequelize > backend/src/infra/database/sequelize/models/index.ts
mi g app mean indexMongoose > backend/src/infra/database/mongoose/models//index.ts
mi g app mean index > backend/src/infra/http/routes/index.ts
mi g app angular appModule > frontend/src/app/app.module.ts
mi g app angular appRouting > frontend/src/app/app-routing.module.ts
mi g app angular appComponentHTML > frontend/src/app/app.component.html
mi g app angular appComponentTS > frontend/src/app/app.component.ts
mi g app angular indexHTML > frontend/src/index.html
mapperidea generate app mean validator entityName=Formulario > backend/src/infra/http/validators/formulario.validator.ts
mapperidea generate app mean validator entityName=Item > backend/src/infra/http/validators/item.validator.ts
mapperidea generate app mean validator entityName=Alternativa > backend/src/infra/http/validators/alternativa.validator.ts
mapperidea generate app mean validator entityName=Sessao > backend/src/infra/http/validators/sessao.validator.ts
mapperidea generate app mean validator entityName=RegistroDoFormulario > backend/src/infra/http/validators/registroDoFormulario.validator.ts
mapperidea generate app mean validator entityName=Transmissao > backend/src/infra/http/validators/transmissao.validator.ts
mapperidea generate app mean validator entityName=Contato > backend/src/infra/http/validators/contato.validator.ts
mapperidea generate app mean sequelizeModel entityName=Formulario > backend/src/infra/database/sequelize/models/formulario.model.ts
mapperidea generate app mean mongoModel entityName=Formulario > backend/src/infra/database/mongoose/models/formulario.model.ts
mapperidea generate app mean model entityName=Formulario > backend/src/domain/entities/formulario.model.ts
mapperidea generate app mean sequelizeModel entityName=Item > backend/src/infra/database/sequelize/models/item.model.ts
mapperidea generate app mean mongoModel entityName=Item > backend/src/infra/database/mongoose/models/item.model.ts
mapperidea generate app mean model entityName=Item > backend/src/domain/entities/item.model.ts
mapperidea generate app mean sequelizeModel entityName=Alternativa > backend/src/infra/database/sequelize/models/alternativa.model.ts
mapperidea generate app mean mongoModel entityName=Alternativa > backend/src/infra/database/mongoose/models/alternativa.model.ts
mapperidea generate app mean model entityName=Alternativa > backend/src/domain/entities/alternativa.model.ts
mapperidea generate app mean sequelizeModel entityName=Sessao > backend/src/infra/database/sequelize/models/sessao.model.ts
mapperidea generate app mean mongoModel entityName=Sessao > backend/src/infra/database/mongoose/models/sessao.model.ts
mapperidea generate app mean model entityName=Sessao > backend/src/domain/entities/sessao.model.ts
mapperidea generate app mean sequelizeModel entityName=RegistroDoFormulario > backend/src/infra/database/sequelize/models/registroDoFormulario.model.ts
mapperidea generate app mean mongoModel entityName=RegistroDoFormulario > backend/src/infra/database/mongoose/models/registroDoFormulario.model.ts
mapperidea generate app mean model entityName=RegistroDoFormulario > backend/src/domain/entities/registroDoFormulario.model.ts
mapperidea generate app mean sequelizeModel entityName=Transmissao > backend/src/infra/database/sequelize/models/transmissao.model.ts
mapperidea generate app mean mongoModel entityName=Transmissao > backend/src/infra/database/mongoose/models/transmissao.model.ts
mapperidea generate app mean model entityName=Transmissao > backend/src/domain/entities/transmissao.model.ts
mapperidea generate app mean sequelizeModel entityName=Contato > backend/src/infra/database/sequelize/models/contato.model.ts
mapperidea generate app mean mongoModel entityName=Contato > backend/src/infra/database/mongoose/models/contato.model.ts
mapperidea generate app mean model entityName=Contato > backend/src/domain/entities/contato.model.ts
mi g app json jsonClass entityName=Formulario > frontend/src/assets/dicionario/formulario.json
mi g app json jsonClass entityName=Item > frontend/src/assets/dicionario/item.json
mi g app json jsonClass entityName=Alternativa > frontend/src/assets/dicionario/alternativa.json
mi g app json jsonClass entityName=Sessao > frontend/src/assets/dicionario/sessao.json
mi g app json jsonClass entityName=RegistroDoFormulario > frontend/src/assets/dicionario/registroDoFormulario.json
mi g app json jsonClass entityName=Transmissao > frontend/src/assets/dicionario/transmissao.json
mi g app json jsonClass entityName=Contato > frontend/src/assets/dicionario/contato.json
mapperidea generate app mean repository entityName=Formulario > backend/src/domain/repositories/formulario.repository.ts
mapperidea generate app mean repository entityName=Item > backend/src/domain/repositories/item.repository.ts
mapperidea generate app mean repository entityName=Alternativa > backend/src/domain/repositories/alternativa.repository.ts
mapperidea generate app mean repository entityName=Sessao > backend/src/domain/repositories/sessao.repository.ts
mapperidea generate app mean repository entityName=RegistroDoFormulario > backend/src/domain/repositories/registroDoFormulario.repository.ts
mapperidea generate app mean repository entityName=Transmissao > backend/src/domain/repositories/transmissao.repository.ts
mapperidea generate app mean repository entityName=Contato > backend/src/domain/repositories/contato.repository.ts
mapperidea generate app mean apiController entityName=Formulario > backend/src/infra/http/controllers/formulario.controller.ts
mapperidea generate app mean apiController entityName=Item > backend/src/infra/http/controllers/item.controller.ts
mapperidea generate app mean apiController entityName=Alternativa > backend/src/infra/http/controllers/alternativa.controller.ts
mapperidea generate app mean apiController entityName=Sessao > backend/src/infra/http/controllers/sessao.controller.ts
mapperidea generate app mean apiController entityName=RegistroDoFormulario > backend/src/infra/http/controllers/registroDoFormulario.controller.ts
mapperidea generate app mean apiController entityName=Transmissao > backend/src/infra/http/controllers/transmissao.controller.ts
mapperidea generate app mean apiController entityName=Contato > backend/src/infra/http/controllers/contato.controller.ts
mapperidea generate app angular model entityName=Formulario > frontend/src/app/modules/formulario/shared/formulario.model.ts
mapperidea generate app angular model entityName=Item > frontend/src/app/modules/item/shared/item.model.ts
mapperidea generate app angular model entityName=Alternativa > frontend/src/app/modules/alternativa/shared/alternativa.model.ts
mapperidea generate app angular model entityName=Sessao > frontend/src/app/modules/sessao/shared/sessao.model.ts
mapperidea generate app angular model entityName=RegistroDoFormulario > frontend/src/app/modules/registro-do-formulario/shared/registro-do-formulario.model.ts
mapperidea generate app angular model entityName=Transmissao > frontend/src/app/modules/transmissao/shared/transmissao.model.ts
mapperidea generate app angular model entityName=Contato > frontend/src/app/modules/contato/shared/contato.model.ts
mi g app angular dataService entityName=Formulario > frontend/src/app/modules/formulario/shared/formulario.service.ts
mi g app angular dataService entityName=Item > frontend/src/app/modules/item/shared/item.service.ts
mi g app angular dataService entityName=Alternativa > frontend/src/app/modules/alternativa/shared/alternativa.service.ts
mi g app angular dataService entityName=Sessao > frontend/src/app/modules/sessao/shared/sessao.service.ts
mi g app angular dataService entityName=RegistroDoFormulario > frontend/src/app/modules/registro-do-formulario/shared/registro-do-formulario.service.ts
mi g app angular dataService entityName=Transmissao > frontend/src/app/modules/transmissao/shared/transmissao.service.ts
mi g app angular dataService entityName=Contato > frontend/src/app/modules/contato/shared/contato.service.ts
mi g app angular appRoutingChild entityName=Formulario > frontend/src/app/modules/formulario/formulario-routing.module.ts
mi g app angular appRoutingChild entityName=Item > frontend/src/app/modules/item/item-routing.module.ts
mi g app angular appRoutingChild entityName=Alternativa > frontend/src/app/modules/alternativa/alternativa-routing.module.ts
mi g app angular appRoutingChild entityName=Sessao > frontend/src/app/modules/sessao/sessao-routing.module.ts
mi g app angular appRoutingChild entityName=RegistroDoFormulario > frontend/src/app/modules/registro-do-formulario/registro-do-formulario-routing.module.ts
mi g app angular appRoutingChild entityName=Transmissao > frontend/src/app/modules/transmissao/transmissao-routing.module.ts
mi g app angular appRoutingChild entityName=Contato > frontend/src/app/modules/contato/contato-routing.module.ts
mi g app mean routes entityName=Formulario > backend/src/infra/http/routes/formulario.route.ts
mi g app mean routes entityName=Item > backend/src/infra/http/routes/item.route.ts
mi g app mean routes entityName=Alternativa > backend/src/infra/http/routes/alternativa.route.ts
mi g app mean routes entityName=Sessao > backend/src/infra/http/routes/sessao.route.ts
mi g app mean routes entityName=RegistroDoFormulario > backend/src/infra/http/routes/registroDoFormulario.route.ts
mi g app mean routes entityName=Transmissao > backend/src/infra/http/routes/transmissao.route.ts
mi g app mean routes entityName=Contato > backend/src/infra/http/routes/contato.route.ts
mi g app angular listComponentHTML listName=Formulario >  frontend/src/app/modules/formulario/list-formulario/list-formulario.component.html
mi g app angular listComponentTS listName=Formulario >  frontend/src/app/modules/formulario/list-formulario/list-formulario.component.ts
mi g app angular detailsComponentHTML editorName=Formulario >  frontend/src/app/modules/formulario/formulario-form/formulario-form.component.html
mi g app angular detailsComponentTS editorName=Formulario >  frontend/src/app/modules/formulario/formulario-form/formulario-form.component.ts
mi g app angular listComponentHTML listName=Item >  frontend/src/app/modules/item/list-item/list-item.component.html
mi g app angular listComponentTS listName=Item >  frontend/src/app/modules/item/list-item/list-item.component.ts
mi g app angular detailsComponentHTML editorName=Item >  frontend/src/app/modules/item/item-form/item-form.component.html
mi g app angular detailsComponentTS editorName=Item >  frontend/src/app/modules/item/item-form/item-form.component.ts
mi g app angular listComponentHTML listName=Alternativa >  frontend/src/app/modules/alternativa/list-alternativa/list-alternativa.component.html
mi g app angular listComponentTS listName=Alternativa >  frontend/src/app/modules/alternativa/list-alternativa/list-alternativa.component.ts
mi g app angular detailsComponentHTML editorName=Alternativa >  frontend/src/app/modules/alternativa/alternativa-form/alternativa-form.component.html
mi g app angular detailsComponentTS editorName=Alternativa >  frontend/src/app/modules/alternativa/alternativa-form/alternativa-form.component.ts
mi g app angular listComponentHTML listName=Sessao >  frontend/src/app/modules/sessao/list-sessao/list-sessao.component.html
mi g app angular listComponentTS listName=Sessao >  frontend/src/app/modules/sessao/list-sessao/list-sessao.component.ts
mi g app angular detailsComponentHTML editorName=Sessao >  frontend/src/app/modules/sessao/sessao-form/sessao-form.component.html
mi g app angular detailsComponentTS editorName=Sessao >  frontend/src/app/modules/sessao/sessao-form/sessao-form.component.ts
mi g app angular listComponentHTML listName=RegistroDoFormulario >  frontend/src/app/modules/registro-do-formulario/list-registro-do-formulario/list-registro-do-formulario.component.html
mi g app angular listComponentTS listName=RegistroDoFormulario >  frontend/src/app/modules/registro-do-formulario/list-registro-do-formulario/list-registro-do-formulario.component.ts
mi g app angular detailsComponentHTML editorName=RegistroDoFormulario >  frontend/src/app/modules/registro-do-formulario/registro-do-formulario-form/registro-do-formulario-form.component.html
mi g app angular detailsComponentTS editorName=RegistroDoFormulario >  frontend/src/app/modules/registro-do-formulario/registro-do-formulario-form/registro-do-formulario-form.component.ts
mi g app angular listComponentHTML listName=Transmissao >  frontend/src/app/modules/transmissao/list-transmissao/list-transmissao.component.html
mi g app angular listComponentTS listName=Transmissao >  frontend/src/app/modules/transmissao/list-transmissao/list-transmissao.component.ts
mi g app angular detailsComponentHTML editorName=Transmissao >  frontend/src/app/modules/transmissao/transmissao-form/transmissao-form.component.html
mi g app angular detailsComponentTS editorName=Transmissao >  frontend/src/app/modules/transmissao/transmissao-form/transmissao-form.component.ts
mi g app angular listComponentHTML listName=Contato >  frontend/src/app/modules/contato/list-contato/list-contato.component.html
mi g app angular listComponentTS listName=Contato >  frontend/src/app/modules/contato/list-contato/list-contato.component.ts
mi g app angular detailsComponentHTML editorName=Contato >  frontend/src/app/modules/contato/contato-form/contato-form.component.html
mi g app angular detailsComponentTS editorName=Contato >  frontend/src/app/modules/contato/contato-form/contato-form.component.ts
mi g app angular listComponentHTML listName=ConsultaLivroRazao >  frontend/src/app/consultas/consulta-livro-razao/consulta-livro-razao/consulta-livro-razao.component.html
mi g app angular consultaComponentTS consultaName=ConsultaLivroRazao >  frontend/src/app/consultas/consulta-livro-razao/consulta-livro-razao/consulta-livro-razao.component.ts
mi g app angular appRoutingChildConsulta consultaName=ConsultaLivroRazao >  frontend/src/app/consultas/consulta-livro-razao/consulta-livro-razao-routing.module.ts
mi g app json jsonConsulta consultaName=ConsultaLivroRazao > frontend/src/assets/dicionario/consulta/consultaLivroRazao.json
mi g app json jsonClass entityName=Formulario > frontend/src/assets/dicionario/formulario.json
mi g app json jsonClass entityName=Item > frontend/src/assets/dicionario/item.json
mi g app json jsonClass entityName=Alternativa > frontend/src/assets/dicionario/alternativa.json
mi g app json jsonClass entityName=Sessao > frontend/src/assets/dicionario/sessao.json
mi g app json jsonClass entityName=RegistroDoFormulario > frontend/src/assets/dicionario/registroDoFormulario.json
mi g app json jsonClass entityName=Transmissao > frontend/src/assets/dicionario/transmissao.json
mi g app json jsonClass entityName=Contato > frontend/src/assets/dicionario/contato.json
mi g app json jsonTransloco translate=en > frontend/src/assets/i18n/en.json
mi g app json jsonTransloco translate=pt > frontend/src/assets/i18n/pt.json
mi g app angular environment > frontend/src/environments/environment.ts
mi g app angular environment > frontend/src/environments/environment.development.ts
mi g app mean envBackend > backend/.env
mi g app mean routeConsultas > backend/src/infra/http/routes/consulta.route.ts
mi g app mean controllerConsultas > backend/src/infra/http/controllers/consulta.controller.ts
mi g app mean serviceConsultas > backend/src/domain/services/consulta.service.ts
mi g app mean repositoryConsultas > backend/src/domain/repositories/consulta.repository.ts
mi g app mean routeRelatorios > backend/src/infra/http/routes/dashboard.route.ts
mi g app mean controllerRelatorios > backend/src/infra/http/controllers/dashboard.controller.ts
mi g app json jsonDashboard relatorioName=Painel > frontend/src/assets/dicionario/dashboard/painel.json
