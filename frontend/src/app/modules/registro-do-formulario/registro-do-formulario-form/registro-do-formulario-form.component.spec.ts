import { ComponentFixture, TestBed } from '@angular/core/testing';

import { RegistroDoFormularioFormComponent } from './registro-do-formulario-form.component';

describe('RegistroDoFormularioFormComponent', () => {
  let component: RegistroDoFormularioFormComponent;
  let fixture: ComponentFixture<RegistroDoFormularioFormComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RegistroDoFormularioFormComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(RegistroDoFormularioFormComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
