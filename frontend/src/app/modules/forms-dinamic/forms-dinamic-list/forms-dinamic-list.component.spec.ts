import { ComponentFixture, TestBed } from '@angular/core/testing';

import { FormsDinamicListComponent } from './forms-dinamic-list.component';

describe('FormsDinamicListComponent', () => {
  let component: FormsDinamicListComponent;
  let fixture: ComponentFixture<FormsDinamicListComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [FormsDinamicListComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(FormsDinamicListComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
