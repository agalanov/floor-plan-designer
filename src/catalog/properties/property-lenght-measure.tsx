import React, { ChangeEvent } from 'react';
import { UNITS_LENGTH, UNIT_CENTIMETER } from './../../constants';
import convert from 'convert-units';
import { FormLabel, FormNumberInput, FormSelect } from '../../components/style/export';
import { Map } from 'immutable';
import { toFixedFloat } from '../../utils/Math';
import PropertyStyle from './shared-property-style';

const internalTableStyle: React.CSSProperties = { borderCollapse: 'collapse' };
const secondTdStyle: React.CSSProperties = { padding: 0 };
const unitContainerStyle: React.CSSProperties = { width: '5em' };

interface PropertyLengthMeasureProps {
  value: Map<string, any>;
  onUpdate: (val: Map<string, any>) => any;
  onValid?: (val: any) => any;
  configs: {
    label?: string;
    hook?: (val: Map<string, any>, sourceElement: any, internalState: any, state: any) => Promise<Map<string, any>>;
    [key: string]: any;
  };
  sourceElement?: any;
  internalState?: any;
  state: any;
}

interface PropertyLengthMeasureContext {
  catalog: any;
}

export default function PropertyLengthMeasure(
  { value, onUpdate, onValid, configs, sourceElement, internalState, state }: PropertyLengthMeasureProps,
  { catalog }: PropertyLengthMeasureContext
) {
  const length: number = value.get('length') || 0;
  const _length: number = value.get('_length') || length;
  const _unit: string = value.get('_unit') || UNIT_CENTIMETER;
  const { hook, label, ...configRest } = configs;

  const update = (lengthInput: number, unitInput: string): any => {
    const newLength: number = toFixedFloat(lengthInput);
    const merged: Map<string, any> = value.merge({
      length: unitInput !== UNIT_CENTIMETER ? convert(newLength).from(unitInput).to(UNIT_CENTIMETER) : newLength,
      _length: lengthInput,
      _unit: unitInput
    });

    if (hook) {
      return hook(merged, sourceElement, internalState, state).then((val: Map<string, any>) => {
        return onUpdate(val);
      });
    }

    return onUpdate(merged);
  };

  return (
    <table className="PropertyLengthMeasure" style={PropertyStyle.tableStyle}>
      <tbody>
        <tr>
          <td style={PropertyStyle.firstTdStyle}><FormLabel>{label}</FormLabel></td>
          <td style={secondTdStyle}>
            <table style={internalTableStyle}>
              <tbody>
                <tr>
                  <td>
                    <FormNumberInput
                      value={_length}
                      onChange={(event: ChangeEvent<HTMLInputElement>) => update(Number(event.target.value), _unit)}
                      onValid={onValid}
                      {...configRest}
                    />
                  </td>
                  <td style={unitContainerStyle}>
                    <FormSelect value={_unit} onChange={(event: ChangeEvent<HTMLSelectElement>) => update(_length, event.target.value)}>
                      {
                        UNITS_LENGTH.map((el: string) => <option key={el} value={el}>{el}</option>)
                      }
                    </FormSelect>
                  </td>
                </tr>
              </tbody>
            </table>
          </td>
        </tr>
      </tbody>
    </table>
  );
}

PropertyLengthMeasure.contextTypes = {
  catalog: (null as any)
};