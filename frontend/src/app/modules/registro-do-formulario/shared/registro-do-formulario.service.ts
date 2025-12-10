import { Injectable, Injector } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { RegistroDoFormulario } from "app/modules/registro-do-formulario/shared/registro-do-formulario.model";
import { BaseResourceService } from 'app/shared/services/shared.service';
import { environment } from 'environments/environment';

@Injectable({
  providedIn: 'root'
})
export class RegistroDoFormularioService extends BaseResourceService<RegistroDoFormulario> {

  protected http: HttpClient

  constructor(protected override injector: Injector) {
    var url = environment.backendUrl + "/api/registrosDoFormulario";

    super(url, injector, RegistroDoFormulario.fromJson)
  }

  getByUsuario(usuarioID: number, tenantConnection: any): Observable<any> {
    const url = `${this.apiPath}/usuario/${usuarioID}`;
    return this.http.post(url, { tenantConnection });
  }

  getByUsuarioAndItemFormulario(usuarioID: number, itemFormularioID: number, tenantConnection: any): Observable<any> {
    const url = `${this.apiPath}/usuarioitem/${usuarioID}/${itemFormularioID}`;
    return this.http.post(url, { tenantConnection });
  }
}
