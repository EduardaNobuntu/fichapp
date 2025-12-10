import { TestBed } from '@angular/core/testing';

import { NavegationHistoryService } from './navegation-history.service';

describe('NavegationHistoryService', () => {
  let service: NavegationHistoryService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(NavegationHistoryService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
