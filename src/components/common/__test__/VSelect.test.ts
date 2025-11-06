import { describe, it, expect } from 'vitest'
import { mount } from '@vue/test-utils'
import VSelect from '../VSelect.vue'

describe('VSelect', () => {
  const defaultProps = {
    id: 'test-select',
    modelValue: '',
  }

  it('should render correctly with required props', () => {
    const wrapper = mount(VSelect, {
      props: defaultProps,
    })

    expect(wrapper.find('select').exists()).toBe(true)
    expect(wrapper.find('select').attributes('id')).toBe('test-select')
  })

  it('should render label when provided', () => {
    const wrapper = mount(VSelect, {
      props: {
        ...defaultProps,
        label: 'Test Label',
      },
    })

    const label = wrapper.find('label')
    expect(label.exists()).toBe(true)
    expect(label.text()).toBe('Test Label')
    expect(label.attributes('for')).toBe('test-select')
  })

  it('should not render label when not provided', () => {
    const wrapper = mount(VSelect, {
      props: defaultProps,
    })

    expect(wrapper.find('label').exists()).toBe(false)
  })

  it('should set select name correctly', () => {
    const wrapper = mount(VSelect, {
      props: {
        ...defaultProps,
        name: 'test-name',
      },
    })

    expect(wrapper.find('select').attributes('name')).toBe('test-name')
  })

  it('should display modelValue as select value', () => {
    const wrapper = mount(VSelect, {
      props: {
        ...defaultProps,
        modelValue: 'option1',
      },
      slots: {
        default:
          '<option value="option1">Option 1</option><option value="option2">Option 2</option>',
      },
    })

    // Check that the value attribute is set correctly
    expect(wrapper.find('select').attributes('value')).toBe('option1')
  })
})
