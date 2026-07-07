import React, { ChangeEvent } from 'react';
import { FormLabel, FormNumberInput } from '../../components/style/export';
import PropertyStyle from './shared-property-style';

interface PropertyNumberProps {
  value: any;
  onUpdate: (val: any) => any;
  onValid?: (val: any) => any;
  configs: {
    label?: string;
    min?: number;
    max?: number;
    hook?: (val: any, sourceElement: any, internalState: any, state: any) => Promise<any>;
    [key: string]: any;
  };
  sourceElement?: any;
  internalState?: any;
  state: any;
}

export default function PropertyNumber({ value, onUpdate, onValid, configs, sourceElement, internalState, state }: PropertyNumberProps) {

  const update = (val: any): any => {
    let number: number = parseFloat(val);

    if (isNaN(number)) {
      number = 0;
    }

    if (configs.hook) {
      return configs.hook(number, sourceElement, internalState, state).then((_val: any) => {
        return onUpdate(_val);
      });
    }

    return onUpdate(number);
  };

  return (
    <table className="PropertyNumber" style={PropertyStyle.tableStyle}>
      <tbody>
        <tr>
          <td style={PropertyStyle.firstTdStyle}><FormLabel>{configs.label}</FormLabel></td>
          <td>
            <FormNumberInput
              value={value}
              onChange={(event: ChangeEvent<HTMLInputElement>) => update(event.target.value)}
              onValid={onValid}
              min={configs.min}
              max={configs.max} />
          </td>
        </tr>
      </tbody>
    </table>
  );
}