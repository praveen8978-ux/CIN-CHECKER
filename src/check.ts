/**
 * The only place the page touches the parser.
 *
 * To connect the real parser, replace the two lines below with:
 *
 *   export { checkList } from './parser';
 *   export const USING_SAMPLE_DATA = false;
 */
export { sampleCheckList as checkList } from './sample/sampleResults';
export const USING_SAMPLE_DATA: boolean = true;
