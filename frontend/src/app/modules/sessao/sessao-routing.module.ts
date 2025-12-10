import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { SessaoFormComponent } from './sessao-form/sessao-form.component'; 
import { ListSessaoComponent } from './list-sessao/list-sessao.component'; 


const routes: Routes = [
  { path: '', component: ListSessaoComponent}, 
  { path: 'new', component: SessaoFormComponent}, 
  { path: ':id/edit', component: SessaoFormComponent} 

];

@NgModule({
imports: [RouterModule.forChild(routes)],
exports: [RouterModule]
})
export class SessaoRoutingModule { }
