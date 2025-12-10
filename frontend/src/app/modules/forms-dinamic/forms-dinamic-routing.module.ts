import { NgModule } from '@angular/core';
import { RouterModule, Routes } from '@angular/router';
import { FormsDinamicComponent } from './forms-dinamic-form/forms-dinamic.component';
import { FormsDinamicListComponent } from './forms-dinamic-list/forms-dinamic-list.component';
import { FormsDinamicTransmitionComponent } from './forms-dinamic-transmition/forms-dinamic-transmition.component';
import { FormsDinamicSessionComponent } from './forms-dinamic-session/forms-dinamic-session.component';
import { RecordsFormsDinamicComponent } from './records-forms-dinamic/records-forms-dinamic.component';


const routes: Routes = [
  { path: '', component: FormsDinamicListComponent },
  { path: ':id/resp', component: FormsDinamicComponent },
  { path: ':id/resp/:session', component: FormsDinamicComponent },
  { path: ':id/transmissao', component: FormsDinamicTransmitionComponent },
  { path: ':id/session', component: FormsDinamicSessionComponent },
  { path: ':id/resp/:idcontato/:session', component: FormsDinamicComponent },
  { path: ':id/resp/:idcontato', component: FormsDinamicComponent },
  { path: ':id/registros', component: RecordsFormsDinamicComponent },

];

@NgModule({
  imports: [RouterModule.forChild(routes)],
  exports: [RouterModule]
})
export class FormsDinamicRoutingModule { }
