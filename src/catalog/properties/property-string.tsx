import React, { ChangeEvent } from 'react';
import { FormLabel, FormTextInput } from '../../components/style/export';
import PropertyStyle from './shared-property-style';

interface PropertyStringProps {
  value: any;
  onUpdate: (val: any) => any;
  configs: {
    label?: string;
    hook?: (val: any, sourceElement: any, internalState: any, state: any) => Promise<any>;
    [key: string]: any;
  };
  sourceElement?: any;
  internalState?: any;
  state: any;
}

export default function PropertyString({ value, onUpdate, configs, sourceElement, internalState, state }: PropertyStringProps) {

  const update = (val: any): any => {
    if (configs.hook) {
      return configs.hook(val, sourceElement, internalState, state).then((_val: any) => {
        return onUpdate(_val);
      });
    }
    return onUpdate(val);
  };

  return (
    <table className="PropertyString" style={PropertyStyle.tableStyle}>
      <tbody>
        <tr>
          <td style={PropertyStyle.firstTdStyle}><FormLabel>{configs.label}</FormLabel></td>
          <td>
            <FormTextInput
              value={value}
              onChange={(event: ChangeEvent<HTMLInputElement>) => update(event.target.value)} />
          </td>
        </tr>
      </tbody>
    </table>
  );
}