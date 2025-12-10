import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from 'environments/environment';
import { MatSnackBar } from '@angular/material/snack-bar';

@Injectable({
  providedIn: 'root'
})
export class EmailService {

  url = environment.backendUrl + '/email';

  constructor(private http: HttpClient) { }

  saveEmail(formId: any, finalHTML: any) {
    let url = this.url + 'salvar-email';

    this.http.post(url, {
      formId,
      html: finalHTML
    });
  }


}
