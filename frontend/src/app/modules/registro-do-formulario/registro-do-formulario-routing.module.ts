import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { RegistroDoFormularioFormComponent } from './registro-do-formulario-form/registro-do-formulario-form.component'; 
import { ListRegistroDoFormularioComponent } from './list-registro-do-formulario/list-registro-do-formulario.component'; 


const routes: Routes = [
  { path: '', component: ListRegistroDoFormularioComponent}, 
  { path: 'new', component: RegistroDoFormularioFormComponent}, 
  { path: ':id/edit', component: RegistroDoFormularioFormComponent} 

];

@NgModule({
imports: [RouterModule.forChild(routes)],
exports: [RouterModule]
})
export class RegistroDoFormularioRoutingModule { }
