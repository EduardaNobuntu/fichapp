import { TestBed } from '@angular/core/testing';

import { StripoService } from './stripo.service';

describe('StripoService', () => {
  let service: StripoService;

  beforeEach(() => {
    TestBed.configureTestingModule({});
    service = TestBed.inject(StripoService);
  });

  it('should be created', () => {
    expect(service).toBeTruthy();
  });
});
