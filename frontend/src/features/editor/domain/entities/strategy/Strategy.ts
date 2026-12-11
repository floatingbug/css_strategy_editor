import type { Step } from './Step'

/**
 * Eine Strategie besteht aus mehreren, voneinander unabhängigen Schritten.
 */
export class Strategy {
  constructor(readonly steps: Step[] = []) {}
}
