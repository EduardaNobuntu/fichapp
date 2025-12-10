// ---------- email-editor.component.ts ----------
import { AfterViewInit, Component, inject } from '@angular/core';
import grapesjs from 'grapesjs';
import { HttpClient } from '@angular/common/http';
import { EditorModule, EditorComponent } from '@tinymce/tinymce-angular';
import { FormsModule } from '@angular/forms';

@Component({
  selector: 'app-email-editor',
  standalone: true,
  imports: [EditorModule, FormsModule],
  template: `
  <h1>TinyMCE 8 Angular Demo</h1>
  <editor
  apiKey="n07dlyafbo7f074lcsrm1kveq06j68vyz0my3cz5ug3luzlq"
    [init]="init"
    licenseKey="gpl"
  />
  `, styleUrls: ['./email-editor.component.scss']

})
export class EmailEditorComponent {
  conteudo: string = '';
  init: EditorComponent['init'] = {
    plugins: 'lists link image table code help wordcount'
  };
}
