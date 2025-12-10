import { AfterViewInit, Component, Input, OnDestroy, OnInit, inject, Injector, ViewEncapsulation } from '@angular/core';
import { BaseFieldComponent } from '../base-field/base-field.component';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { MatDialog, MatDialogModule } from '@angular/material/dialog';
import { MatInputModule } from '@angular/material/input';
import { EditorDialogComponent } from './text-editor-dialog.component';
import { CommonModule } from '@angular/common';
import { DomSanitizer, SafeHtml } from '@angular/platform-browser';
import { MatIconModule } from '@angular/material/icon';

@Component({
  selector: 'app-text-editor',
  standalone: true,
  imports: [
    ReactiveFormsModule,
    MatDialogModule,
    MatInputModule,
    CommonModule,
    MatIconModule
  ],
  templateUrl: './text-editor.component.html',
  styleUrls: ['./text-editor.component.scss'],
  encapsulation: ViewEncapsulation.Emulated // padrão - usar None só se precisar
})
export class TextEditorComponent extends BaseFieldComponent implements OnInit, OnDestroy, AfterViewInit {
  @Input() label: string = '';
  @Input() isRequired: boolean = false;
  @Input() className: string = '';

  private dialog = inject(MatDialog);
  constructor(injector: Injector){
    super(injector);
    this.sanitizer = inject(DomSanitizer);
  }

  public inputValue = new FormControl<string | null>(null);
  private sanitizer: DomSanitizer;

  ngOnInit(): void {}
  ngAfterViewInit(): void {}
  ngOnDestroy(): void {}

  openEditor(): void {
    const dialogRef = this.dialog.open(EditorDialogComponent, {
      maxWidth: '100vw',
      width: '100vw',
      height: '100%',
      panelClass: 'full-screen-dialog',
      disableClose: true,
      autoFocus: false,
      data: { content: this.inputValue.value }
    });

    dialogRef.afterClosed().subscribe((result: string) => {
      if (result !== undefined) {
        this.inputValue.setValue(result);
        this.inputValue.markAsDirty();
      }
    });
  }

  get previewHtml(): SafeHtml {
    return this.sanitizer.bypassSecurityTrustHtml(this.inputValue.value || '');
  }

  get formattedLabel(): string {
    if (!this.label) return '';
    let label = this.label.replace(/([A-Z])/g, ' $1');
    label = label.replace(/\b\w/g, c => c.toUpperCase());
    return label.trim();
  }
}
