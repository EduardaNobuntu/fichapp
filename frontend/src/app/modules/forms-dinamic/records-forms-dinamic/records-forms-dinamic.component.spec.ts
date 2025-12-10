import { ComponentFixture, TestBed } from '@angular/core/testing';

import { RecordsFormsDinamicComponent } from './records-forms-dinamic.component';

describe('RecordsFormsDinamicComponent', () => {
  let component: RecordsFormsDinamicComponent;
  let fixture: ComponentFixture<RecordsFormsDinamicComponent>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [RecordsFormsDinamicComponent]
    })
    .compileComponents();

    fixture = TestBed.createComponent(RecordsFormsDinamicComponent);
    component = fixture.componentInstance;
    fixture.detectChanges();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });
});
