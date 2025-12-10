import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FormsDinamicComponent } from './forms-dinamic.component';

describe('FormsDinamicComponent', () => {
  let component: FormsDinamicComponent;
  let fixture: ComponentFixture<FormsDinamicComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FormsDinamicComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FormsDinamicComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
