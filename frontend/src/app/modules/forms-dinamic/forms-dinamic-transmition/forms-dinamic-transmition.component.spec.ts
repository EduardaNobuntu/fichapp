import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FormsDinamicTransmitionComponent } from './forms-dinamic-transmition.component';

describe('FormsDinamicTransmitionComponent', () => {
  let component: FormsDinamicTransmitionComponent;
  let fixture: ComponentFixture<FormsDinamicTransmitionComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FormsDinamicTransmitionComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FormsDinamicTransmitionComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
