import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FormsDinamicSessionComponent } from './forms-dinamic-session.component';

describe('FormsDinamicSessionComponent', () => {
  let component: FormsDinamicSessionComponent;
  let fixture: ComponentFixture<FormsDinamicSessionComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FormsDinamicSessionComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FormsDinamicSessionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
