import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { AlternativaFormComponent } from './alternativa-form/alternativa-form.component'; 
import { ListAlternativaComponent } from './list-alternativa/list-alternativa.component'; 


const routes: Routes = [
  { path: '', component: ListAlternativaComponent}, 
  { path: 'new', component: AlternativaFormComponent}, 
  { path: ':id/edit', component: AlternativaFormComponent} 

];

@NgModule({
imports: [RouterModule.forChild(routes)],
exports: [RouterModule]
})
export class AlternativaRoutingModule { }
